# Run book: F-023 Risk and escalation register

For the person supporting the hub. Simulated mode only so far.

## Finding out what happened

| Question | Where to look |
|---|---|
| A user reports a failed risk action | Ask for the time. The backend log line carries the **request id**, the door, the outcome and the duration. It holds no risk title, description or note |
| Why was someone refused, or told "not found"? | F-006's **access log**: refusals and restricted reads, with the request id. A hidden risk and a missing risk give the same answer on screen on purpose |
| Who escalated or cleared a risk, and when? | The **escalation history** on the risk's page. History rows cannot be changed or deleted |
| Who was to be told about an escalation? | The escalation event row for that escalation. Delivery is F-032; nothing is sent today |
| Who changed an owner or a field? | The record store's change history (the audit call context); no risk door returns it |

## No new metric or alert

F-023 adds none. It has no queue, no schedule, no background work and no new component: every action is one request that
answers the user at once, so F-001's request logging and health checks already show a failure. The first thing that
could fail silently is delivery of escalation events, and that arrives with F-032, which carries its own monitoring.

## Settings an administrator holds

- The risk matrix (bands, colour levels, cells) and the ELT and Board contacts are rows in the settings table, changed
  through `changeRiskMatrix` and `changeEscalationContacts`. The screens are F-034.
- With no matrix row the screens say "No band set"; with no contacts an escalation saves and says nobody will be told.

## Rollback

1. If F-032 has merged, revert its escalation-event reader first: it depends on the event table.
2. Revert the F-023 merge commits, with the five change requests (CR-F023-01 to CR-F023-05) they carry.
3. Run `npm run generate` to rebuild the pack version that came before F-023's, and its seeds.

No data migration: the new tables hold only F-023 rows, no stored risk was escalated before F-023, and `escalatedTo`
returns to its earlier type. There is no cloud resource or tenant change to undo.
