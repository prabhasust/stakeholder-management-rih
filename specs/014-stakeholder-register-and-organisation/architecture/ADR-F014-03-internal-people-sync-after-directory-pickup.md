# ADR-F014-03 — Internal-people sync runs in the backend after the F-009 directory pick-up

**Status**: Proposed (G3). **Owner**: architect; security lead consulted. **Source**: FR-023, D19, NFR-SEC-A11,
constitution P6, SYS-006 `acts_as` (commit `8d1e204`); research R-05; `contracts/internal-people-sync.md`.

## Context
No user is present. The F-009 pick-up already runs in the backend, reads the directory through CON-01 as the service
and holds the current hub users (**Observed**, `services/bff/src/directory-access/directory-pickup.ts`). F-012's job
runner refuses a job whose system `acts_as` does not start with "service"; SYS-006's starts with "signed-in user"
(**Observed**, `services/background/src/domain/job.ts:96`).

## Decision
A sync module `services/bff/src/directory-access/internal-people-sync.ts`, run after each successful pick-up (an
additive listener) and on demand by the scenario trigger `internal-people-sync`. It reads user details through CON-01
as the service and writes through CON-08's `writeInternalPerson` as the listed directory-sync identity (CR-F014-01
part C), which may create and update people of type Internal only and is refused to user tokens.

## Options
1. **After the pick-up, in the backend (chosen)**: reuses the membership record and schedule; no change to F-012.
2. An F-012 background job: needs F-012's identity check changed, and a second copy of who the hub users are.
3. Write as a signed-in user: no user is present; P6 forbids borrowing one.

## Consequences
The sync's credential is a separate service persona in simulated mode; in hosted mode, the managed identity and its
Dataverse security role (create and update on contacts of type Internal only) are set up by a person (OI-F014-04,
with F-011). Failures leave the last values and are retried on the next run (IA-08).
