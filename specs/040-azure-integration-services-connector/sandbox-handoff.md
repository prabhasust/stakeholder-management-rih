# Sandbox hand-off: CON-22 (for a person)

**Needs input.** The agent has run nothing against a real service. **No simulated run is evidence of how the real service behaves** (NFR-INT-11, CF-21, FR-029). Sandbox means the UST Azure subscription, with empty test entities and synthetic data only.

## T-SBX-00: before the first run (person running the sandbox; security lead)

| Precondition | Who | Setting |
|---|---|---|
| Australian region of the namespace and the workflow host recorded (OI-03) | platform owner | `CON22_PROCESSING_LOCATION` (one of `australiaeast`, `australiasoutheast`, `australiacentral`, `australiacentral2`) |
| Permission approved and entity-scoped: Service Bus Data Sender and Data Receiver on the four entities only, and the run permission on each listed workflow only (OI-02) | security lead | `CON22_PERMISSION_APPROVED=true` |
| Limits answered (OI-06): time limit, attempt cap, back-off, call budget, breaker, request limit, **largest message**. The SYS-020 value (256 KB on the Standard tier **[Confirm]**) is set before the flag; 1,024 bytes is a test-only value | tech lead | the `CON22_*` limit settings, then `CON22_LIMITS_APPROVED=true` |
| `general` recorded for SYS-020 in the integration catalogue (OI-04 decided `general` only), with `SYS020_APPROVED_DATA_CLASSES` changed to match in the same reviewed change. Without this nothing can be sent, and the sending cases of the suite fail by name | compliance owner; developer | none |
| Entities created with duplicate detection on; the held-aside queue with `MaxDeliveryCount` 2,000 | person running the sandbox | `CON22_QUEUE`, `CON22_TOPIC`, `CON22_SUBSCRIPTION`, `CON22_HELD_ASIDE_QUEUE` |
| A workflow listed and approved in ADR-F040-03 (OI-01). It must be idempotent on the tracking id | security lead | `CON22_ENABLED_WORKFLOWS` |
| Every **[Confirm]** fact checked (DEC-F040-09) | person running the sandbox | none |
| A module whose default export is `async (audience) => token`, from the person's managed identity or sign-in. Never committed | person running the sandbox | `CON22_PARITY_TOKEN_SOURCE` |

Record each flag with who set it.

## T-SBX-01: the same contract tests

With the `CON22_*` sandbox settings of `data-model.md` §8 set, on empty test entities:

```
CON22_MODE=sandbox CON22_PARITY_TOKEN_SOURCE=<your module> npx vitest run tests/contract/con-22-parity.test.ts
```

The output **must** state `con-22 parity target: sandbox (location <region>)`. A run that does not is not sandbox evidence. Any difference from the simulated run is a fault in the mock, to be fixed there (CF-22).

## Not covered by the parity suite

Behaviour only the mock has: the fault modes, the malformed fixture, the workflow's "seen before" flag and the mock's request log. In sandbox check by hand: a malformed message moved to the held-aside queue; redelivery after a lock ends; what a second start of the same workflow does; encryption at rest. Connector specification §10 lists everything the simulation cannot prove.
