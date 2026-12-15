# G3 pack — 041-saas-product-connector — prepared by agent for human review

**Needs input.** Second G3 submission, after plan feedback 1 (`review/plan-feedback-1.md`, "Not approved"). B1 to B9 and the other points are applied to the plan documents. **This gate cannot pass yet** (plan feedback 1): OI-01, OI-02, the REG-001/002/003/009 decision and the DC-02 class approval are not recorded and their due gate is not moved, and E09 has not run (§5). **G2 is stale by design** (§6). **Contracts were not linted or parsed** in this session.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/041-saas-product-connector/spec.md` (G2 + three G2 conditions; unchanged this round) | `4a54f5d4722f88ed3f48b12121951666d3e90c216e50e1fcb798a329c131d148` |
| `plan.md` | `59acaee4a2426a8a3da030fb8aebfeaa9acad34f3296226e8a4934749d8f9ac8` |
| `research.md` | `3390bef86d688bd4106cb217271e88e6f6f59dba9ccdcc0725ee2e6dc0298de1` |
| `data-model.md` | `e4a497e189c5370b7b604b5b186b693a72fc21bfc1a4bcab44af561cd4c0ef5d` |
| `quickstart.md` | `03414eb67de4494f97a6a394f984665aa37668b898c09c15b19995d37b87041c` |
| `contracts/saas-product.openapi.yaml` | `4d6c36835c93f9f37ddfa94b3b3a10f495a5950f45cef4257e86e8970b98beb7` |
| `contracts/saas-webhook.openapi.yaml` | `b7a14b0fda450de5cfd20b1e305d17ba4665a6d59442d037fe79b8eec7154508` |
| `contracts/saas-bff.openapi.yaml` | `eb8c9280f7baa205c66cab92df6cdf421b6e2527ce9adf6554ee62be7b216609` |
| `contracts/saas-ports.md` | `7731cd8e3b47358de37989acb1cd32c6cdcfe5f76fdec08164f0b5ab32548c09` |
| `contracts/sys-017-seed.schema.json` | `fd2330b971ffb3f82c533b93d12e720e2bf1886dd16589cd8b489cd5bb27d49c` |
| `threat-model.md` (D04) | `8cd4ee06636f704f4c7cd174434acdba09d122053aa4613ecd05daffcd5db8d2` |
| `privacy-assessment.md` (D12) | `ae03a0f7e32cddb02f7dff178695f0a15a7910375fc2ae0c80148fec5c771d89` |
| `ring-fencing-residency.md` (D14) | `47422ee5be647ee7edde5f2bd1448f1d4e7a3e9edfd282ac47fc68445346ce3f` |
| `nfr-verification-plan.md` (D05) | `ebf894e82de07d5c9b895074bbec34d90336e010abf36a538b00cfa5feed34d3` |
| `test-strategy.md` (D07) | `10a167ac299f3d9f9becdc4ae24c70955caf8171931b81b0da81c95000c8d91e` |
| `cost-model.md` (D13) | `43ba8cc580940f5a28f4b932a4cd8428c788d7883e0e97f8258cae2b2ab11507` |
| `connector-specifications/CON-23.md` (D11) | `a6c7ae5bd4179b13f737f44e05f275bc872dc06dbb9f79c4ee6b50acdb4aecc1` |
| `mock-specifications/saas-mock.md` (D15) | `f4eccb05fbb5a1067a099800761c8dabf66bd22fdabc37384c5d10a1042f5fd7` |
| `architecture/ADR-F041-01-generic-saas-slice-and-connector.md` | `dc2557439b13b1981161c98f02c5bc215ffa68c2d411c74d0c004364cfcb3bfa` |
| `architecture/ADR-F041-02-signed-webhook-entry-point-in-the-bff.md` | `478eb910b0b5372ff3625de6abdffc8118541092cc506e3b37c083eceaf3ccad` |
| `architecture/ADR-F041-03-saas-domain-ports-and-f012-jobs.md` | `59dcf61a45662d4614d38a47ccf4116c3d9ddb63660eaf7c2d643dfde052fd42` |
| `architecture/ADR-F041-04-sys-017-seed-shape-and-pack-2-11-0.md` | `9fb439f77d4617225cf632c442b265b319e32b05303fc8054447b3b12a648480` |
| `checklists/plan.md` | `4c286c3c5871b85cf50f297acb9d3f7bd549c6bfe9e41605d550f16f469a3d03` |
| `checklists/open-items.md` | `92c1efc382b0eba305e98db343f3345fd8f0a00610134838f765d6cc9ccc746d` |
| `checklists/spec-changes.md` | `3ce224bc3d5ed539df2d134fd3e4ff9af7ba5faf67477bc1199607ad909093c1` |
| `clarifications-pending.md` | `90e4f62e0d7b997caac643f6aa9efa3650d5a23467737fdb2589371c0f9e93fd` |
| `docs/architecture/architecture.md` (§15) | `3f71c39d66749f924a9931904f2951bc9cb96ad0885f82f76773cdb4c2b0ef55` |

## 2. Summary in five lines

1. CON-23 sends and reads records as the service; with SYS-017's empty approved list every send is refused before any read or call. A field's class can be raised, never lowered, and the source is read again before a held send is delivered.
2. A held send waits up to the retry limit, then is held aside with a support alert naming the item; the hub's send route needs an `Idempotency-Key`.
3. `POST /webhooks/saas` is signature-checked; every refusal is logged and counted in a security event; only a `processed` change can supersede another.
4. The ring-fence probe tests the webhook door against a started system and says "not run" without one.
5. A SaaS mock, three administrator-only routes, `packages/saas-domain` and pack 2.10.0 → 2.11.0.

## 3. Trace coverage

- **Covered in the plan**: FR-001 to FR-024, NFR-001 to NFR-004, SC-001 to SC-012, each mapped to a component and named tests.
- **Partial, as the spec states**: IT-64 send half (OI-01); IT-35, IT-101, IT-102 (this feature's part only); NFR-PERF-10 headroom (F-036); NFR-AVL-10 and SAAS-10 (console display F-047); NFR-SEC-L01 (webhook refusals only).
- **Narrower than the words**: SC-011 (a probe run with no backend reports "not run"); IT-79 and SC-005 deliver with no person only for outages shorter than three job runs (§5).
- `speckit-govgates-trace` was not run.

## 4. Review results

Plan review pass 1 (`reviews/plan-review.md`) and plan feedback 1: nine blocking points (B1 to B9) and the other points, applied. **Not re-reviewed.** Next pass: an independent reviewer, including E09.

Four reviewer notes where the application differs from, or has a consequence beyond, the feedback (`plan.md` "Reviewer notes"):

- Event ids are limited to 64 characters, not 128, so the work-item reference stays within F-012's 128.
- The retry limit (2) means a longer outage needs support to send items back.
- Naming the item in the alert changes F-012 FR-005's rule for the two SaaS jobs.
- A probe run with no backend does not satisfy SC-011's "every run".

## 5. Decisions needed (options and recommendations in `checklists/open-items.md`)

**Block this gate** (record, or move the due gate in writing):

| Item | Owner |
|---|---|
| OI-01: SYS-017's data classes; the linked stakeholder reference | Architect; compliance owner |
| OI-02: SYS-017's processing location | Architect; compliance owner |
| REG-001, 002, 003, 009 applicability for F-041 | Compliance owner |
| DC-02: approve the data classes | Compliance owner |
| E09 review | Reviewer |

**Confirmed by approving G3, unless changed**: DEC-F041-01 to -04, -06, -09, -11, -14; DEC-F041-15 (a discarded read-back records no outcome); DEC-F041-16 (class order); DEC-F041-17 (item ref in the alert).

**Already decided by plan feedback 1**: Q8; DEC-F041-05, -07, -08, -10, -12 (rotation every 90 days or the vendor's shorter schedule; closes OI-03), -13; A-04 to A-06.

**Later**: hosted stores (before any hosted run); what a send is made from (the feature that gives SaaS data a purpose); contract lint (by G5); OI-04.

## 6. Changes since last approval

G2 approved `spec.md` at `f7b43612dfbd`. The plan stage applied only the approver's three conditions (`checklists/spec-changes.md`). **Observed** 2026-12-08: `check_gate.py --feature 041 --gate G2` → `STALE`. Approving G3 re-approves `spec.md` at `4a54f5d4722f`. `spec.md` was not changed for plan feedback 1, so it still lists OI-03 as open and reads "Default Q8".

Change requests: CR-F041-01 (seed schema, pack 2.11.0); CR-F041-02 (started system, background wiring, probe option); CR-F041-03 (BFF routes, three problem kinds, log reasons); **CR-F041-04 (new: additive F-012 interface members, `job-events.schema.json` 1.1.0)**. New in-process interfaces: `SaasProductPort` 1.0.0 and the `saas-domain` ports.

## 7. Agent self-check

- **Rules**: A1, A4, A6; no human-owned file edited; no approval written. The agent made no commit; the driver's snapshot commits hold work in progress.
- **Checks run (Observed)**: `check_gate.py --baseline` PASSED (WVR-001 note); G2 STALE (§6). Build, lint, type check, tests: **not run** (no code changed). Contract lint: not run (Spectral absent). Contract parse: not run (the command needed approval; it is task T-CTR-00). Residency and Graph scope checks: not run (no code or register change).
- `/speckit.checklist` was applied by hand from the skill's steps (`checklists/plan.md`); its G2 stop was not applied, because applying feedback is not a gated stage. Its ticks are the author's, not a review.
- **Injection suspects**: none.

## 8. Recommendation (the agent's, not a decision)

Record the four items of §5 (recommended: keep nothing sendable, move OI-01 and OI-02 to the feature that names a product, record the product-wide REG rows as applying), run the next review with E09, then decide G3.

Waiting for human decision on G3.
