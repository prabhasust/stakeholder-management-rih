# CR-F031-01 — How the no-user work reads the role mapping, scope mapping, digest defaults and choices (spec OI-04, OI-08)

**Status**: **Open — the owner decides in the G3 approval record (DEC-F031-01).** Raised at plan as the G2 approval
record requires ("OI-04 raised as a G3 change request at plan", 15 Dec 2026). The data handling of the digest and notice
is **not delegated** (FB3-7): no agent or coordinator decides this. **Date**: 2026-12-15.

**Changes (option B)**: `spec.md` FR-016 one sentence (the owner's); `governance/semantics/integration-catalogue.yaml`
SYS-006 `acts_as` (human-owned; the owner edits); F-005 connector port and records mock (one operation pair, one call
context, mock rule RS-38); the real store's security role for the identity (a person, before sandbox).

## Why a decision is needed

Who is due a notice depends on the group-to-role mapping, the default day, time and channel, and each user's choice.
Who moved depends on the scope mapping. All of them are rows in the record store (**Observed**: `identity.hubGroupRoles`,
`identity.hubGroupScopes`, `notification.digest.dayAndTime` in `srih_setting`; the choice table of ADR-F031-05). The
backend reads setting rows only as the signed-in user, never cached (**Observed**). FR-016 says the job "MUST NOT read
or write the record store with no user present", and the spec's OI-04 says to stop and raise it if no way exists
without a new service use. No way exists (`research.md` R-03).

## Option A — copies kept with a user present (meets FR-016's words)

- The backend forwards the four setting values and each user's choice to the background service whenever a person
  saves one (settings doors F-006 and F-034, the profile door); the job and the sync read only those copies.
- **Costs**: a second copy of the group-to-role mapping (the duplication P3's 1.4.0 amendment forbids; needs its own
  CR on F-006); a new non-Dataverse store for the copies (P20, a new hosted resource, residency and cost); an empty
  copy after a fresh start gives no notices until a person saves again; every future write path of the mapping must
  forward. The sync has no scope mapping, so **Moved is never written** (FR-009, Story 3 scenario 8 unmet).

## Option B — one narrow listed service read (recommended)

- A third listed service use of CON-08, **"the no-user settings read"**: read only;
  - `readNoUserSettings(context)`: the `srih_setting` rows with keys `identity.hubGroupRoles`,
    `identity.hubGroupScopes`, `notification.digest.dayAndTime`, `notification.digest.defaultChannel`; key and value
    only;
  - `readDigestChoices(context)`: active `srih_digestchoice` rows; `user`, `channel`, `day` only.
- Own call context `NoUserSettingsCallContext` (the F-014 `DirectorySyncCallContext` and F-021 `ReminderCheckCallContext`
  pattern), refused to every user token; used by the notice job and by the internal-people sync's mover rule only.
- Mock rule **RS-38**: persona `MOCK-RECORDS-NO-USER-SETTINGS-PERSONA` (`records-no-user-settings`), run-bound token,
  simulated mode only. Any other table, row, column, route or method → 403, nothing changed; a user token and the
  backend service's get none of this. Early warning only (NFR-INT-11); the real role is set and checked by a person in
  sandbox (OI-F031-02).
- **Meets**: P6 ("work without a user uses a listed, least-privilege service identity ... every business record is
  still read and written as the signed-in user"); FR-016's "MUST read no business record"; one mapping (P3); Dataverse
  as the home (P20).
- **Needs**:
  1. FR-016's sentence "...and MUST NOT read or write the record store with no user present" replaced, for example by
     "...and MUST NOT read any business record or write anything with no user present; its only record-store read is
     the listed no-user settings read of the setting rows and digest choices named in the plan" (proposed wording; the
     owner writes it). Story 6 scenario 2 and SC-008 change from "no request from the job" to "no request from the job
     except the listed no-user settings read".
  2. Catalogue SYS-006 `acts_as`: add "a third service use with no user present: the no-user settings read (F-031
     FR-016, FR-009), read only, of the setting rows identity.hubGroupRoles, identity.hubGroupScopes,
     notification.digest.dayAndTime and notification.digest.defaultChannel (key and value) and the digest choices (user,
     channel, day); it reads no business record and writes nothing". The job's `listedServiceUseByConnector` holds the
     words "the no-user settings read" (F-012 FR-003 checks them at start-up).
  3. The Dataverse role for the identity (a person; with OI-F014-04's hosted identities).

## Recommendation

Option B. It is the smaller change, keeps one mapping and one home, and is the only option that meets FR-009's mover
rule. If the owner chooses A, `plan.md` "If CR-F031-01 is refused" lists what changes.

## Evidence

TS-27 (the request log holds only the two listed reads from the job), TS-13 (mover marked), TS-41 (RS-38 refuses every
other table, column and method, and every user token).
