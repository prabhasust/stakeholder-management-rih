# Run book: F-039 Dynamics 365, Power Apps and Power Pages connectors

For the people who run the hub. Nothing here deploys anything or reaches a real system. Only simulated mode runs; sandbox is
run by a person (`specs/039-dynamics-365-power-apps/sandbox-handoff.md`) and live exists only in a client environment.

## What it does
- **CON-19 Dynamics 365:** the web app reads contacts and companies through `GET /api/v1/dynamics/*`, as the signed-in user.
- **CON-20 Power Apps:** a Power App calls four reads through `GET /api/v1/app-actions/{actionId}`: `list-stakeholders`,
  `read-person`, `read-organisation`, `list-organisation-people`. The reply is what the web app would show that user, minus
  every `restricted` and `opinion` value.
- **CON-21 Power Pages:** the job `portal-submission-read` reads new consultation submissions and keeps identifiers and counts only.
  It has no schedule: a person starts it.
- **Today no record content leaves.** The integration catalogue approves no data class for SYS-015, SYS-019 or SYS-024, and
  records no Australian location for SYS-015 and SYS-019 (open item OI-01). Every connector fails closed.

## Start
- `npm run start:local` starts the hub with the three mocks: Dynamics 365 on 3464, the portal site on 3465 and the app client on 3466.
  A mock refuses to start if its seed was built for another pack version; run `npm run generate` first.
- `CON19_MODE`, `CON20_MODE` and `CON21_MODE` must be `simulated`. Any other value stops the start (`LocalStartRefused`).
- `CON20_POWER_APP_CLIENT_IDS` lists the Power App client ids the BFF accepts, comma-separated. Empty or mistyped means no Power App is
  accepted. That is the safe state, not a fault.

## What to watch
| Signal | What it means |
|---|---|
| `connector_disabled` line, with a reason | The connector is off: `location_not_approved` (OI-01 open), `live_refused`, or `setting_missing`. The BFF answers 503 |
| Health `unknown` with mode `disabled` | The same. Never read it as working |
| Health `unavailable` | The target does not answer, or the breaker is open for 30 seconds after five failures |
| `request.refused`, reason `caller_not_allowed_on_route` | A Power App token on a web route, a web token on an app action, or an unlisted client. Also an `access.denied` event. A rise can mean a wrong client id list or someone probing |
| `request.refused`, reason `role_refused` | A user without the view right asked an app action for one record |
| `request.refused`, reason `action_not_offered` | An app action that is not one of the four |
| Run `failed`, failure category `forbidden` (job `portal-submission-read`) | CON-21 is disabled. The reason is in the job's last result |

## What each refusal answers
| Answer | Meaning |
|---|---|
| 401 | No, expired or foreign user token |
| 403 `not_allowed` | The caller or the role is not allowed (see the reasons above) |
| 404 | The record is hidden from this user or does not exist; one body for both |
| 429 | Throttled; `Retry-After` says when |
| 502 | The target's reply failed the contract; nothing was passed on |
| 503 | The connector is disabled, or the target is down |
| 504 | The target timed out |

## OI-01 switch-over
A person does these in order. The agent never edits the catalogue.
1. Record SYS-015, SYS-019 and SYS-024's data classes and Australian processing location in `governance/semantics/integration-catalogue.yaml`.
2. Rebuild the pack: `npm run generate`, `npm run validate`, `npm run reconcile`.
3. Run T-CAT-02. It fails if the answer key's catalogue version differs from the catalogue's.
4. Run T-IT69, T-IT116 and T-IT117. They then assert that data flows, not that it is refused.
The catalogue is read on every call, so a running hub honours the change on the next call.

## Limits of this build
- The handed-on submission identifiers are in memory. A restart forgets them, so the next run hands the same submissions on again.
  A hosted run needs a durable store first (DEC-F039-07).
- The user's Dynamics 365 token in simulated mode is signed by the identity mock. The real on-behalf-of exchange is open item OI-F017-03.
- Power Platform calls come from shared Microsoft addresses; the simulated limit counts per client address. A per-user limit is needed before sandbox (DEC-F039-14).
- No sandbox start-up wiring exists yet (see the sandbox hand-off).

## Rollback
Revert the F-039 merge. Run `npm run generate` to confirm the previous pack version and seeds. No hub table, cloud resource or migration exists, so nothing else moves.
