# ADR-F031-07 — This build holds no notice inputs: no service credential, no copy of the mapping

**Status**: Proposed (architect), for the owner to confirm. **Date**: 2026-12-15. **Feature**: F-031.
**Source**: tasks gate feedback #1 (coordinator ruling under DLG-001, "most restrictive interim; owner may overturn").

## Context

The weekly notice job (FR-016, FR-020, FR-022) needs three inputs: the group-to-role mapping (`identity.hubGroupRoles`),
the digest default day, time and channel, and each user's choice (DNJ-02 rows 1 to 3). Two ways to give them to the job
were on the table:

- **Option B** (CR-F031-01): a no-user settings read (`readNoUserSettings`, RS-45) with an application-only identity.
- **Option A** (G3 interim): the backend forwards a copy of each input to the background service when a person saves it.

DEC-F031-01 option A was a coordinator interim, **not an owner decision**. Option A needs a **second copy of the
group-to-role mapping**, a **service credential** for the forward, and **held notice inputs** in the background service.
Those are security and data-handling changes that DLG-001 does not delegate.

## Decision (this build)

1. **No service credential.** Nothing in F-031 calls the background service as the backend's service identity, and no
   internal route is added to accept such a call.
2. **No copy of the group-to-role mapping**, and no copy of the digest defaults or of any user's choice, anywhere outside
   the record store row and the settings that already hold them.
3. **The P6 row's option B use is not approved** (the "no-user settings read", RS-45, `readNoUserSettings`,
   `readDigestChoices`). Nothing of it is built. The P6 listing in `plan.md` carries only the two uses that exist today:
   F-014's directory-sync write (widened by `personStatus` on internal people only) and the CON-01 read-only directory
   read that F-009 already holds.
4. **The weekly notice machinery is not built.** Its tasks stay in `tasks.md`, marked **blocked by DEC-F031-01**, so the
   set is complete when the owner decides. They are: the forwarding (T086, T088, T089), the job and its tests
   (T092 to T102), the notice parts of T110, T113, T115 and T116, and the two change-request tasks T132 and T133.
5. **No digest notice is sent in this build.** FR-016 and SC-008 are recorded as **not met** until the owner decides.
   The digest itself (FR-017 to FR-019, opened in the hub) and the user's choice (FR-021) are built.
6. **The Moved gap stays** (OI-F031-DEC01): with no scope mapping a mover is never marked Moved; the mover rule of
   FR-009, Story 3 scenario 8 and SC-005 are partial and carried, not claimed.

## What the owner decides

Reverse to option B (CR-F031-01 B, RS-45, a real store role, OI-F031-02), or approve option A with its change requests on
F-006 and F-034 (T132), the route contract (T133), the P6 listing of the credential use and a durable store for the copies
(H3 of `analysis.md`: with in-memory copies a restart means no notices until the next save). Or amend FR-016 and SC-008.
Until then T086, T088, T089, T092 to T102, T132 and T133 do not start.

## Consequences

- Zero new hosted resource, zero new service use, zero new Graph scope (residency and cost lines unchanged: `cost-model.md`).
- `connector-impact.md` and the contracts `digest-notice-job.md` and `internal-person-status.md` carry a "not built in this
  build" note (T005).
- The choice door (`changeDigestChoice`) saves the user's row and forwards nothing.

## Alternatives rejected for this build

Option A as designed at G3 (security and data-handling change, not delegated); option B (needs the owner and a real store
role). Neither is chosen until the owner decides.
