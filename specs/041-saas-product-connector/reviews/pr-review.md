# Independent review: pr gate

Blocking findings: 0

Pass: 1. Feature F-041, branch `sdd/F-041` compared with `chore/sdd-factory-setup`, including the five uncommitted files. Verdict: **Ready for human decision**.

**Stale approvals (expected, re-approve at this gate).** `check_gate.py --gate G4` fails only on these:
- G3: `data-model.md`, `contracts/saas-bff.openapi.yaml`, `contracts/saas-ports.md`, `contracts/saas-product.openapi.yaml` (updated by tasks).
- G4: `tasks.md` (Phase 10 added by converge, so more than ticks).

The baseline check passes.

**Decide at this gate** (the G5 pack states both, and approving settles them):

1. **Send-back after "record store down".** `review/convergence-feedback-2.md` item 4 says support can send it back. It cannot: `not_sent` is final and send-back answers 409. Either accept the build as it is, or raise a change request.
2. **Test evidence.** `register-offline` and `earlier-features-on-pack-2-8` failed a first re-run made with four files in one command, then passed when each ran by itself. The second run is the first one that is truly "alone". I did not re-run either file.

## Blocking
- None.

## Worth fixing
- **R-01 (Medium)** `packages/saas-domain/send-requests.ts` (`deliverPendingSend`, `giveUp`) and `docs/runbook-f041.md` "A support alert about an item" (FR-013, "never sent twice"). A send can end `not_sent` after an earlier attempt already reached the product. Sequence: the attempts time out after the product stored the record (T-FLT-06 shows this can happen), the request stays `pending`, then the next run's recheck fails (record store down, source changed). The run book then says to ask again with a new `Idempotency-Key`, which would make a second record. This is from reading the code; I did not run it. Nothing can be sent in this build. Fix: have the run book say to check the product first when earlier attempts had failed. Before any real product, keep that fact on the send request and name it in the alert.
- **R-02 (Medium)** `packages/saas-domain/outcomes.ts`, `if (read.error.category === "bad_data") return finish("rejected", …)` (data-model §5.4; NFR-AVL-11). §5.4 gives `rejected` to a reply that fails the contract and says any other connector error is held aside. `bad_data` also covers a product 400, 413 or 3xx and `too_many_pages` (more than 20 pages changed since the event's time). Each of these closes the delivery as `rejected`, with no support alert and no send-back. Fix: record `rejected` only for `ruleId === "reply_not_contract"`, hold the rest aside, and add a unit case for `too_many_pages`.
- **R-03 (Low)** `mocks/saas-product/access-rules.ts` `isProtected` (FR-019; spec Edge Cases). The spec says the mock refuses an offer of any ring-fenced or `restricted` item. Only filter plants and ring-fenced items are refused, as SM-05 is written. The seed's only restricted items are plants, so nothing differs today. Fix: add `item.sensitivity === "restricted"` and correct SM-05.
- **R-04 (Low)** `tests/` (SYN-KEY-06; spec Story 5 independent test). Only T-WH-06 reads its expected result from the answer key. The `saasTests` entries for T-SEND-01, T-DCF-01, T-DCF-02, T-WH-01 to 05, T-READ-01 and the fault fixtures are compared only with the generator's own rules (`tests/unit/saas-answer-key.test.ts`). T-DCF-01 uses a made-up record, not the seed records its key entry describes. Fix: have those tests take expected values from the key, or send each seeded record once and compare.
- **R-05 (Low)** SC-011 and FR-009. After the T053 decision, a plain `npm run probe` reports `webhookDoor=not-run`. Only `npm test -- saas-probe` writes the plan file, so a person cannot probe a running system's webhook door by command. `spec.md` and `plan.md` still describe the address in the simulation settings. Fix: correct the approved text at the next replan, and add a way to write the plan file if a person should run this.
- **R-06 (Low)** `quickstart.md` step 1 names pack 2.11.0; the seed is 2.14.0. Fix: correct the number.
- **R-07 (Low, RD)** Missing spaces left in changed lines: `services/bff/src/server.ts:711` (`"/api"||`, an existing line), `connectors/saas-product/saas-product-connector.ts:7` and `:125`, `outbound-filter.ts:76`, `packages/saas-domain/send-requests.ts:9`, `ports.ts` (`TargetCheck ="ok"`), `scripts/local-system/system-definition.ts:57`. Lint does not catch them. Fix: restore the spaces.
- **R-08 (Advisory)** `connectors/saas-product/outbound-filter.ts` `sourceClass`. The file says an unknown class is never sent, but a source with no `scope` or no `dataClass` would pass as general or public. The types require both and no real source reader exists yet. Fix: return `restricted` when either is missing, before a real reader is added.
- **R-09 (Process)** Commits are not one per task (AGENTS.md; convergence feedback 1). The history holds "wip snapshot" commits; `implementation-notes.md` lists the files per task.

**Still for a person:** gitleaks and Spectral have not run (a secret scan is part of the five checks).

**Assumed defaults to confirm by approving**

| Default | Where |
|---|---|
| Q8: the mock applies the seed's access rules to the hub's service identity (owner: security lead) | spec Clarifications |
| Ring-fenced scopes are read as the user who asked; a hosted run needs a way to act for that user | notes, T050 |
| A refusal by the hub's own rate limit does not count for or against the breaker | notes, T052 |
| A simulated start refuses a product address on another computer; a bad limit disables the connector | notes, T054 |
| Outside simulated mode, a missing limit disables the connector | notes, Decisions taken by default |
| An unreadable webhook secret at run time gives 503 | notes, Decisions taken by default |

## Checked and found sound
- **Seed output, counted** in `data/synthetic/seeds/sys-017.json` (pack 2.14.0), 30 items:
  - 20 records (COM-001 to 020), against at least 20.
  - 4 webhook events, 2 of them older halves of out-of-order pairs, against at least 4 and 2.
  - 4 filter plants (2 restricted, 2 opinion) and exactly 2 fault fixtures.
  - All 30 are in `network` scope, with 30 `responsiblePersonId` and 30 `permittedViewers`.
  - The answer key has 30 `saasTests` entries.
  - There are 25 seed files, and all name 2.14.0.
- **Webhook entry point:** the signature covers time and raw body and is compared in constant time. The 5-minute window applies both ways and can only be narrowed. The secret is read for each delivery. Nothing is stored before the signature passes. A repeat is checked again and stored once. Refusals are logged and sent as events without the body.
- **Outbound filter:** restricted, opinion, security and prohibited fields and the linked stakeholder reference never pass. An unreadable ring-fence setting counts as restricted. Everything is checked again at delivery, and the connector filters again itself.
- **Nothing is sent today:** the catalogue list is empty, the test-only list is refused outside a simulated test, and live mode gives the disabled connector.
- **Retries and breaker:** only time-outs, 429, 502 to 504 and network failures are retried, `Retry-After` on 429 is honoured, and one idempotency key serves every attempt.
- **Routes:** the three SaaS routes are for the hub administrator only, and `changes` returns ids and times with no content.
- **Protected and sensitive areas:** no change under `apps/`, `.github/`, `prompts/`, `AGENTS.md`, standards or semantics, and no new package. The seed review records are in the product owner's own commit.
- **The reworded `timeout` and `bad_data` problem titles:** the web app shows its own messages, so no screen text changes.
- **Checks I ran (Observed, simulated mode):**
  - `npm test -- saas- background-item-alerts served-contracts door-inventory foundation-scan --maxWorkers=3`: 45 files, 324 tests pass.
  - `type-check` and `lint` pass.
  - Residency and Graph scope checks pass.
  - Not run by me: `build`, the full suite and the browser set. For those I rely on the G5 pack.

## Sources used

| Path | Version |
|---|---|
| `prompts/independent-review.md`, `prompts/author-self-check.md` | working tree |
| `governance/prompts/reviews/E06-code-review.prompt.md` | 2.4.0 |
| `specs/041-saas-product-connector/spec.md` | `4a54f5d4722f` (hash as listed in the G5 pack) |
| `specs/041-saas-product-connector/data-model.md` | `52c930ef898d` (hash as listed in the G5 pack) |
