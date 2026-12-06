# Contract — internal-people sync (FR-023, FR-011; Story 7; research R-05, R-06; ADR-F014-03)

**Ready for review.** No user calls this. It runs in the backend-for-frontend with no user present.

## IPS-01 When it runs
- After each **successful** F-009 directory pick-up run (`directory-pickup.ts`, "on success replace the record"),
  through an additive `afterSuccessfulPickup` listener; and on demand through the scenario trigger
  `internal-people-sync` (`scripts/hub-job-triggers.ts`, the same mechanism as `directory-pickup`). One run at a time;
  a trigger during a run waits for it.

## IPS-02 What it reads (CON-01 / SYS-001, as the service, read-only)
- The hub users are the accounts in F-009's current membership record (hub-group members).
- For those accounts: `listUsers` with fields `id, givenName, surname, mail, jobTitle, businessPhones, department`
  (`businessPhones`, `department` added by CR-F014-02). Permission: `Directory.Read.All` (application, approved; no
  new scope). Paged with the target's cursor (IA-13).

## IPS-03 What it writes (CON-08 / SYS-006, as the listed directory-sync service identity)
- Operation: `writeInternalPerson` (CR-F014-01 part C), one **upsert keyed on `hubUser`** per account (Dataverse
  alternate key; **Inferred**, OI-F014-01). The identity never reads a record, so it needs no read right:
  - no person with `hubUser = id` → the store **creates** a `contact` with the fields of `data-model.md` §2
    (`personType: internal`, `scope: hub-wide`, `sensitivity: general`, `responsiblePerson: id`, `source: directory`,
    `verified: true`);
  - one exists → the store **updates** the directory fields only (`givenName`, `familyName`, `positionTitle`,
    `workEmail`, `workPhone`, `branch`); a value that does not change adds no history entry.
- Nothing else. The identity may not read, create or update any other row or table, any person of type `external`,
  any relationship assignment or link, and may not archive or delete, or change `scope`, `sensitivity`,
  `personType`, `hubUser` or `responsiblePerson` of an existing row (mock rule RS-18; the real store's security role,
  OI-F014-04). A user token presenting this identity is refused.

## IPS-04 Failure
- CON-01 fails (down, slow, throttled, bad data) → the run ends `failed`; nothing is written; internal people keep
  their last values (spec edge case). F-009 decides access, not this run.
- CON-08 fails for one account → that account is `failed`, the run continues with the rest; the next run writes
  it again (IA-08: an upsert is safe to run twice).
- The run result is `{ startedAt, finishedAt, written, failed }`, counts only (no id or name of a person in any log
  line; F-009 privacy threat P-01 rule).

## IPS-05 Evidence
- Simulated: TS-31 to TS-33. Sandbox (a person): the real store refuses each write of IPS-03's list; mocks are
  early warning only (NFR-INT-11).
