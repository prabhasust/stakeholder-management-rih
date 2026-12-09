# Connector specification impact (D11) — F-021

**Ready for review.** No new connector or backend. CON-08 and the records mock change together (P18; CR-F021-01).
Live mode stays refused (decision 2), and a person runs sandbox. CON-04 (Teams, SYS-003) and CON-02 (Outlook mail,
SYS-002) are **not used**: F-032 delivers reminders (Q1, confirmed at G2; G2 condition 5).

| Connector | System | Mode in this build | Change | Mock change | Mock exists? | Contract file | Specification to update |
|---|---|---|---|---|---|---|---|
| CON-08 | SYS-006 Dataverse | simulated | CR-F021-01, parts A to E:<br>- commitment fields `removal`, `dueDateSetOn`, `closedBy`, `closedOn` (mapping, the user lookup `closedBy`)<br>- `status` becomes an enum `open`, `in-progress`, `done`, `cancelled`, and `dueDate` and `status` are required on create<br>- new table `srih_commitmenthistory` (canonical `commitment-history`, `child-of` the commitment, user lookup `actedBy`)<br>- restore extended to commitments (RS-12)<br>- `listRelated` for the existing `consulted` and `informed` relationships<br>Reused, not added: `createRecord`, `readRecord`, `listRecords` (with `whereIn`, `orderBy`), `updateRecord`, `archiveRecord`, `applyChangeSet` (with `associate` and `disassociate` writes), `restoreRecord`, `hasHiddenLinks`. The commitment doors do not use `searchRecords` (R-10) | columns and enum; `PARENT_COLUMN` and the kind class for `srih_commitmenthistory`; **RS-22** (history rows create and read only); RS-12 extended so a commitment with `removal` set may be restored; `listRelated` over the two navigations already in `operations.ts`; `SPEC.md` rows | Yes (F-005) | `specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml`, `record-store-port.md` | F-005 connector specification and `mocks/record-store/SPEC.md` |
| CON-08 (service use) | SYS-006 | simulated, **only after DEC-F021-01** | CR-F021-01 part F: a read-only path for the background service identity, limited to the reminder read listed below | **RS-23**: the service identity may read only the listed columns, the `informed` relationship and the `commitment.reminders` row; `title` is returned only for a `general` commitment (two-step read); anything else is refused, and so is a user token on this path | Yes (F-005) | as above | as above, and the background service's store call (CR-F021-06) |
| CON-04, CON-02 | SYS-003, SYS-002 | not used | — | — | — | — | — |

Mock rule ids continue from the highest in use, **RS-21** (**Observed**: `mocks/record-store/SPEC.md`; RS-20 is
already used twice and is not reused here).

## Service-identity uses (constitution P6)

**One new use is proposed, and is not built until DEC-F021-01 is approved.** It is the background service's read for
the reminder answer (FR-016; CR-F021-06). Today the catalogue's CON-08 `acts_as` allows one service use only, the
directory sync (**Observed**, `governance/semantics/integration-catalogue.yaml`). The store call in the background
service refuses a service identity (**Observed**, `services/background/src/…/dataverse-store-call.ts:10`). The
catalogue is human-owned, so the agent proposes wording only. Every other F-021 read and write is made as the signed-in
user.

**Decided: DEC-F021-01 option A, narrowed (security lead, plan gate feedback 1). The owner will edit
`integration-catalogue.yaml` with this wording before G4; the agent has not applied it.** Append to SYS-006 `acts_as`:

> "; a second service use with no user present: the commitment reminder read (F-021 FR-016, for F-032), read only, as a
> two-step read. Step 1 reads only commitment `id`, `responsiblePerson`, `dueDate`, `dueDateSetOn`, `status`, `state`,
> `removal`, `scope` and `sensitivity`, the `informed` relationship, the setting `commitment.reminders`, and the access
> facts (memberships) of the users it names. Step 2 reads `title`, and only for a commitment whose sensitivity is
> `general`. It never reads a title for any other commitment, and never reads descriptions, closure notes, links or
> history; it writes nothing (D18, D19, NFR-SEC-A11)"

The reminder service read therefore returns `title` only where sensitivity is `general`. For every other commitment it
reads only `id`, owner, due date, status and sensitivity (plus the scope, state and removal facts the rule needs to
exclude it). RS-23 enforces the same two steps.

The real store role for this use is set and checked by a person in sandbox (OI-F021-01). If the owner does not list it,
the fallback is research R-05 option B: F-021 ships the rule module and the reminder contract only, and F-032 owns the
read and its listing.

## Five fault modes per new operation shape (FR-035; SIM-MCK-05)

The five modes are down, slow (10-second delay), throttled (HTTP 429), bad data and duplicate.

They apply to:
- create, read, list (`whereIn`, `orderBy`) and update of commitments with the new fields;
- create and list of `commitment-history`;
- `applyChangeSet` with history rows and `associate` / `disassociate` writes;
- `listRelated` (consulted, informed);
- archive and restore;
- after DEC-F021-01, the service read.

Expected behaviour:
- retry only on 429, 503, 504 or a time-out (IA-09), then the problem that the door maps to a plain message (FR-034);
- a change set is never half applied;
- a store time-out after the send is `outcome_unknown`;
- for the reminder job, a store failure gives a failed run with a support alert and no partial answer.

Tests: TS-32 and TS-33.

## Simulated and sandbox parity (FR-035)

The CON-08 contract tests of TS-33 are written once. The agent runs them in simulated mode, and a person runs the same
file in sandbox mode. The expected results are the same in both. Mock results are early warning, not proof that the
real store enforces the rules (NFR-INT-11). The sandbox items are OI-F021-01, -02, -03 and -06.

## Certification

No change to live-mode readiness. Certification for live is a person's job, in a client environment (NFR-INT-12).

## Sources used

As `plan.md` "Sources used".
