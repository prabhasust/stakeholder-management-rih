# Quickstart: validate F-017 in simulated mode

**Ready for review (G3).** A run guide, not implementation. Everything here is simulated: no tenant, no internet, synthetic data only. Contracts: `contracts/`; data: `data-model.md`; test ids: `test-strategy.md`.

## Prerequisites

- Node.js 24.18.0 and npm 11.16.0 (`package.json` engines); OpenSSL for the local certificate.
- No connector mode set to `live` (`CON02_MODE`, `CON03_MODE` unset or `simulated`).

## 1. Install and build the pack

```bash
npm ci
npm run generate      # pack 2.6.0; re-derives all 25 files in data/synthetic/seeds/
npm run validate      # pack against the catalogue
```

Expected: `data/synthetic/seeds/sys-002.json` and `sys-021.json` record `packVersion` `2.6.0`, every item has `ownerUserId` and one permitted viewer, no mail item above `sensitive`, no calendar item above `general-personal` (T-SEED-01, T-SEED-06, T-SEED-10).

## 2. Start everything

```bash
npm run start:local
```

Expected: one `local-start: part=outlook-mail url=https://127.0.0.1:3445 result=ready` line and one for `outlook-calendar` on 3446, no `mock-SYS-002` or `mock-SYS-021` line, and `ready-in-seconds` under 300 (T-MCK-01). With `CON03_MODE=live` the command refuses and starts nothing (T-MODE-02).

## 3. Run the feature's suites

```bash
npm test -- tests/contract/outlook   # contracts, mapping, seed schemas
npm test -- tests/integration/outlook # access, privacy, changes, subscriptions, faults, intake
npm test -- tests/security/outlook    # tokens, TLS, change-point SSRF, deployment guard
npm run probe                         # ring-fence probe including the five mail and calendar sub-doors
```

Expected: all pass. Key observations: another user's message gives `not_found` with the same body as a missing one (T-ACC-02); private, confidential and personal events never appear (T-PRV-01); a notification entry with the wrong client state is refused and counted while a matching entry in the same body is accepted (T-SUB-02); a call with no user token never reaches a mock (T-ID-01, T-ID-03).

## 4. Play government mail and meetings

```bash
npm run scenario -- tests/scenarios/samples/mail-send.yaml
npm run scenario -- tests/scenarios/samples/calendar-invite.yaml
npm run scenario -- tests/scenarios/samples/calendar-end.yaml
```

Expected: the run report shows each event `accepted` (no longer `target-not-present`); the engager's mailbox and each attendee's calendar change (T-MCK-07).

## 5. Full checks before saying done

```bash
npm run build && npm run lint && npm run type-check && npm test
python3 governance/scripts/check_residency.py     # SYS-002, SYS-021 still "not recorded" (OI-03): a warning, not a failure
python3 governance/scripts/check_graph_scopes.py  # passes: no scope string in code (DEC-F017-17)
```

## Sandbox (a person only)

After OI-01 (permissions approved), OI-03 (location recorded Australia) and OI-F017-03 (on-behalf-of token available): set `CON02_MODE=sandbox`, `CON03_MODE=sandbox`, the sandbox URLs and a public HTTPS `CON03_NOTIFICATION_ADDRESS`, then run the same contract suites (T-PAR-01). Any difference is fixed in the mock.
