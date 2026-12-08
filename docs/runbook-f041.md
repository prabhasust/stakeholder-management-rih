# Run book: F-041 SaaS product connector

For the people who run the hub. Nothing here deploys anything, and nothing here reaches a real product: no product is
named, and only the simulated mode runs.

## What it does
- A hub administrator can ask for a record to be sent (`POST /api/v1/saas/send-requests`), read what changed in the
  product (`GET /api/v1/saas/changes`) and see whether it can be reached (`GET /api/v1/saas/health`).
- The product tells the hub about a change at `POST /webhooks/saas`, signed with a shared secret.
- Two jobs do the work: `saas-send` and `saas-webhook-readback`.
- **Today nothing is sent.** The integration catalogue approves no data class for the product, so every request is
  refused as `no_class_approved`.

## What to watch
| Signal | What it means |
|---|---|
| Health says `unavailable` | The product does not answer, or the connector stopped calling it for 30 seconds after five failures |
| Health says `unknown` | The state cannot be told (throttled, key refused, unreadable reply), or the connector is disabled. Never read it as working |
| `connector_disabled` line at start | The mode, processing location or a `CON23_*` setting stops the connector. The line gives the reason |
| Metrics `saas.calls`, `saas.call.duration`, `saas.call.retries` | One set for each call, by operation and outcome |
| `request.refused` log lines and `access.denied` events naming `webhook-entry-point` | Deliveries refused at the entry point. A rise can mean a wrong secret or somebody probing |
| A support alert naming `saas-send:<id>` or `saas-webhook-readback:<event id>` | That item needs a person. See below |

## A support alert about an item
- **Category `forbidden` on a `saas-send` item that is not in the held-aside list**: the send was stopped because the
  approved classes, the location or the source record changed after it was asked for, or the record store could not be
  read at delivery, so the ring-fenced scopes were unknown. It is final and cannot be sent back. Ask for a new send
  (with a new `Idempotency-Key`) if one is still wanted, once the record store answers again.
- **Any other alert**: the item is held aside. It was tried three times, or the failure was one a retry cannot mend.

Held-aside items are listed at `GET /v1/held-aside-items` on the background service, for a hub administrator.

### Send back
`POST /v1/held-aside-items/{itemRef}/send-back` with an `Idempotency-Key`. The reply is `202`, the item gets one more
try, and the same send identifier is used, so the product does not store it twice. First check that health says
`available`.

### Discard
`POST /v1/held-aside-items/{itemRef}/discard` with an `Idempotency-Key` and a body such as
`{ "reasonCategory": "no-longer-needed" }`. The reply is `200`. A discarded send is closed and never sent; a discarded
change notice records no outcome. The audit record is its trace.

## Keys and secrets
- `saas-service-key` (calls to the product) and `saas-webhook-secret` (deliveries from it) are held in the secret
  store. In simulated mode both are made up at each start, so a restart replaces them.
- For a real product: replace each **every 90 days, or on the vendor's schedule if that is shorter** (DEC-F041-12).
  Both are read again for every call and delivery, so a new value takes effect without a restart. A delivery signed
  with the old secret is then refused, so change the product's copy at the same time.
- The backend does not start without the webhook secret.

## Limits of this build
The send requests, accepted deliveries and outcomes are held in memory. **Stopping the system loses pending sends and
unprocessed deliveries.** A hosted run needs durable stores first.

## Rollback
Revert the F-041 merge. There is no data to move back: the stores are in memory and the seeds return with the revert.
