# ADR-F021-04 — The reminder read for the background service needs a listed CON-08 service use

**Status**: Proposed (G3). **DEC-F021-01 decided: option A, narrowed** (security lead, plan gate feedback 1); the
catalogue owner lists the use before G4, so the service read is **not built until the listing is in place**. **Owner**: architect; security lead; integration catalogue
owner (a person). **Source**: FR-016; Story 4 sc. 10; constitution P6 ("Work without a user uses a listed,
least-privilege service identity"); D18, D19 @ Functional Specification v1.5; research R-05.

## Context
FR-016 asks this feature to give the background service an answer to "which reminders are due on a day", read under
its service identity, for every commitment. F-032 then sends the reminders with no user present.

The approved integration catalogue lists one service use only for SYS-006 / CON-08:

> `acts_as: "signed-in user …; one service use with no user present: the directory sync creates and updates people of
> type Internal only, nothing else"`

(**Observed** `governance/semantics/integration-catalogue.yaml`, SYS-006.)

The code and mock enforce the same limit:
- `services/background/src/adapters/dataverse-store-call.ts:10` says "CON-08 acts as a signed-in user and refuses a
  service identity" (**Observed**).
- `findIdentityProblems` refuses a job whose catalogue row does not allow a service (**Observed**
  `services/background/src/domain/job.ts:98-108`).

The catalogue is human-owned, so the agent may not list this use.

## Options (DEC-F021-01)

| Option | What it means | Trade-off |
|---|---|---|
| **A (recommended)** | The catalogue owner lists a second CON-08 service use: the commitment reminder check reads and never writes (**Proposal**). F-021 builds the read (CR-F021-01 F, CR-F021-06) | Meets FR-016 in this feature. The security lead must accept one more listed service identity |
| B | F-032 owns the read and asks for its own listing. F-021 ships only `packages/commitment-rules` and `contracts/commitment-reminders.md` | FR-016's "make available" moves to F-032. In F-021, Story 4 sc. 10 is met only by contract and unit tests |
| C | Reminders are worked out only for the signed-in user (a "my reminders" read) | Cannot run with no user present, so it fails D18 and FS-COM-03 |

The read for option A, narrowed, is a **two-step read**:
- **Step 1, every commitment:** `id`, `dueDate`, `dueDateSetOn`, `status`, `state`, `removal`, `responsiblePerson`,
  `scope` and `sensitivity`; no title.
- **Step 2, only where `sensitivity` is `general`:** `title`. Never read for any other commitment.
- the `informed` relationship;
- the `commitment.reminders` setting;
- the access facts (groups) of the named users.

## Decision
**A, narrowed** (security lead, plan gate feedback 1): the reminder service read returns `title` only where sensitivity
is `general`; for other commitments it reads only `id`, owner, due date, status and sensitivity (with the scope, state
and removal facts that exclude closed or removed commitments). This matches the reminder content rule (R-5 of
`contracts/commitment-reminders.md`): above general, a reminder carries only reference and link.

The owner edits `integration-catalogue.yaml` with the wording in `connector-impact.md` before G4. **FR-016 and Story 4
sc. 10 stay Open, not satisfied, until that listing exists.** The tasks stage builds the rule package and its contract
tests first. The service read (CR-F021-01 F, CR-F021-06) is built only after the listing is in place.

## Consequences
Under option A:
- The identity reads more than any user-facing door does, but never writes.
- Its reply holds only the reminder fields (`commitment-reminders.md`).
- Each recipient is still decided by F-006's own rule (`accessOfNamedUser`, `mayOpen`), so nobody who may not open a
  commitment is named.
- The real store's role for this identity is checked in sandbox by a person (OI-F021-04).
