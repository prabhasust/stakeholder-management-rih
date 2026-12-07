# ADR-F041-03: `packages/saas-domain` ports processed by two F-012 jobs

**Status**: Proposed (G3). **Owner**: architect. **Date**: 2026-12-08.

## Context
Q6 decided that held sends go through F-012's held-aside mechanism; FR-007 needs accepted deliveries held and processed separately, once. The connector may hold no state (CF-04). The BFF and the background service need the same stores.

## Decision
A new shared module `packages/saas-domain` holds the ports `SaasSendRequestStore`, `SaasWebhookInbox`, `SaasWebhookOutcomeStore`, `SourceRecordReader` and the domain functions. In simulated mode the started system creates one in-memory adapter of each and gives it to both the BFF and the background service in its single process (the pattern of F-008's in-memory security-event outbox). Jobs `saas-send` and `saas-webhook-readback` (`services/background/src/jobs/`) collect from them; F-012 gives `waiting`, the breaker skip and `holdAside` with a support alert; F-012 has no attempt limit, so each job applies `CON23_RETRY_LIMIT` itself (data-model §4.3). The `saas-send` job never creates an item. The module also declares `OutboundGate` and `SaasSender`, which CON-23 implements, so the domain imports no connector. F-012 gains optional or additive members (CR-F041-04): `JobRunContext.runId`, `Job.alertNamesItem`, `Job.onSentBack`, `Job.onDiscarded`, `SupportAlert.itemRef`.

## Consequences
No schema change in the record store. Hosted runs need persistent adapters (DEC-F041-06, open, before any hosted or sandbox run). Changes to the started system are CR-F041-02. Alternatives: R-04 in `research.md`.
