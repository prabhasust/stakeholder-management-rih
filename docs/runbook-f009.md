# Run book: F-009 joiners, movers and leavers

**Status**: Draft for the code gate (G5). Every step is marked **Run** (seen to work in this session, 2026-12-04,
through the named test) or **Not run**. Simulated mode only: no tenant, no network beyond this computer, synthetic data
only. Labels as `specs/009-joiners-movers-and-leavers/implementation-notes.md`.

## What the hub does

The backend reads the members of every pick-up group from the directory (CON-01, as the service, read only) every
`directoryPickup.everyMinutes` (15) minutes, and on demand from the scenario engine (`directory-pickup`). Every `/api`
request is decided on the groups both the token and the last successful read hold. If the last successful read
**started** `membershipMaxAgeMinutes` (60) minutes ago or more, every `/api` request is refused with 503
`identity_unavailable` ("We can't confirm your access right now. Try again in a few minutes."). This is fail closed
on purpose (FR-010).

A separate one-minute health timer (`directory-pickup-health`) watches the pick-up. It keeps running when the pick-up
has stopped or hangs (FR-025).

## The "Flow failure" alert with `flowId=directory-pickup`

**What it means.** No pick-up run has succeeded for `alertAfterMinutes` (30) minutes since the start of the last
successful run. The hub sends one F-008 security event `flow.failed` with detail
`flowId=directory-pickup;step=read_members;refusal=<cause>`, and F-008's "Flow failure" rule raises one alert.
**Run**: `tests/integration/f009-pickup-health.test.ts` (TS-F009-HLT-01, HLT-02, HLT-05).

| `refusal=` | Meaning |
|---|---|
| `unavailable` | The directory (or the identity mock) did not answer, or answered 5xx, after every retry |
| `timeout` | The directory was slower than `callTimeLimitSeconds` (20) after every retry |
| `throttled` | The directory kept answering 429 beyond `retryLimit` |
| `bad_data` | A reply did not match the expected shape; not retried; nothing granted from it |
| `unauthorised`, `forbidden` | The service identity was refused (credential or consent) |
| `not_found` | A pick-up group is missing (check the profile's `groupIds`) |
| `stopped` | No run has **failed** since the last success: the pick-up stopped or a run never returned |

**Users are refused 30 minutes after the alert** (60 minutes after the last successful run's start), unless a read
succeeds first. One alert per outage: further failures in the same outage send nothing more; after a success, a new
outage sends one new event (**Run**: HLT-02).

**Two replicas** may each send one event when their last successes fall in different 15-minute slots; in the same slot
the shared F-008 outbox keeps one (threat T-12, accepted). Two alerts for one outage is expected, not a second fault.

### Checks, in order

1. **The directory.** Is Entra ID (or, in simulation, the identity mock) answering? In simulation: the identity mock's
   status page and its fault mode (`mocks/identity/`). **Run** for each fault mode:
   `tests/integration/con-01-member-accounts-faults.test.ts`.
2. **CON-01's credentials.** The service credential named by `directoryConnector.credentialName` (read through the
   secret store, never printed). A `forbidden` cause points here, or at a removed `Directory.Read.All` consent.
   **Not run** (sandbox; a person).
3. **The backend's pick-up.** The backend writes one log line per run with counts and categories only
   (`PickupLogLine`: no ids, no names). No line for 15 minutes or more means the pick-up stopped (`refusal=stopped`):
   restart the backend. In simulation, the engine trigger `directory-pickup` runs it at once
   (**Run**: `tests/integration/f009-on-demand.test.ts`).

When a read succeeds, access returns on the next request; nobody needs to sign in again unless their token predates a
group the directory added (the web app then refreshes it once).

## Support administrators

A UST support administrator reaches business records only while F-008's elevation check says an elevation is active,
and is refused at once at its approved or early end (no hour). If the check fails, they are refused (fail closed).
While the elevation is active they may view, never export, change or delete, the records and documents in the
elevation's scopes and levels (CR-F009-04). **Run**: `tests/integration/f009-elevation.test.ts` ELV-01 to ELV-08,
including the start and end events at the SIEM mock and exactly one restricted-read alert; the engine run of the four
elevation files is `tests/integration/f009-every-change-kind.test.ts`.

## Job control

Every F-012 job-control action a person takes goes through the backend's relay (`/api/job-control/v1/...`), decided on
confirmed groups. A removed or disabled administrator is refused and nothing reaches the background service
(**Run**: `tests/integration/f009-job-control-relay.test.ts`). If the background service does not answer in time the
relay answers 503 `dependency-unavailable`; the caller may retry with the same `Idempotency-Key`. With no
`jobControl` in the profile the relay routes do not exist (404).

## Rollback

1. Revert the F-009 commits on the branch (a person; the agent never pushes or merges).
2. Regenerate the synthetic pack at 2.4.0 (`data/synthetic/config/pack.json`, then `npm run generate` and
   `npm run validate`). **Not run.**
3. At the same time as step 1, a person removes `directoryPickup` and `jobControl` from the profiles in
   `environments/` (DEC-F009-07). Do both together: the pre-F-009 profile schema refuses a profile with these settings
   (**Run**: T005's first failing run), and F-009's code refuses to start without `directoryPickup` (fail closed, by
   design).

No data migration is needed: the membership record is in memory only and is rebuilt on start.

## Sources used

| Path | Version | Hash (first 12) |
|---|---|---|
| `specs/009-joiners-movers-and-leavers/spec.md` (FR-010, FR-013, FR-025 to FR-028) | approved at G2 | see G5 pack |
| `specs/009-joiners-movers-and-leavers/threat-model.md` (T-12, T-14) | approved at G3 | see G5 pack |
| `tests/fixtures/environment-profiles/simulated.json` (`directoryPickup`) | this branch | n/a (fixture) |
| `tests/fixtures/environment-profiles/simulated-local.json` (default for `npm run start:local`; the generated seed's groups) | this branch | n/a (fixture) |
