# CR-F031-11 — F-012 background service: the notice request outbox and a job that reads the directory

**Status**: Proposed; approver the architect (F-012 owner) (DEC-F031-11). **Owner feature**: F-012 (merged). Additive.
**ADR**: ADR-F031-04. **Contract**: `contracts/digest-notice-job.md`.

## Change

- New port `services/background/src/domain/ports/notice-request-outbox.ts` (`request(notice)`, idempotent on
  `requestKey`; `list()` on the simulated adapter only) and adapter `adapters/in-memory-notice-request-outbox.ts`.
  `BackgroundServiceOptions.stores` may pass a durable one later (DEC-F012-02).
- New job `services/background/src/jobs/weekly-digest-notices.ts` (`connectors: ["CON-01", "CON-08"]`), with adapters
  `adapters/no-user-settings-reader.ts` (CON-08, CR-F031-01 option B) and `adapters/hub-group-members.ts` (CON-01,
  reusing F-009's `PickupDirectory` read). Registered by `scripts/start-background-simulated.ts`.
- The job uses F-012's `RecipientGuard` with a real `HubUserDirectory` built from the same group read (today only the
  test stand-in exists, **Observed**); the guard still fails closed.

## Not changed

The runner, scheduler, item idempotency, retry, hold-aside, alerts, job control and trigger rules. `NotificationSink`
stays the synthetic test job's.

**Evidence**: TS-27 to TS-32.
