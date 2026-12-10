# Ring-fencing and residency assessment (D14): SaaS Product Connector (F-041)

**Status**: Draft for the compliance owner (read-only assessment). Triggered by the spec's flag: sending records to a SaaS product is an export to a connector target, and the webhook entry point is a new inbound door. **Source**: DC handling table, DC-05, DC-13; NFR-INT-08, NFR-ARC-02; SAAS-03; SIM-MCK-11, SIM-MCK-16; constitution P7, P9.

## 1. New places a record can be seen, sent or stored

| Surface | Record content? | Access rule applied | Ring-fenced items | Test |
|---|---|---|---|---|
| Send to SYS-017 (connector target) | Filtered fields only; none while the list is empty | Hub administrator asks; F-006 rules when a source reader exists (DEC-F041-05); class filter | Every field of a ring-fenced (`access.ringFencedScopes`) or `restricted` source becomes `restricted` and is never sent | T-SEND-01, T-DCF-01, T-DCF-02 |
| Webhook entry point (inbound) | Ids and a time only | Signature | Not applicable (no hub record returned) | T-WH-02, T-RFP-01 |
| `/api/v1/saas/changes` | Product ids and change times only | Hub administrator | No content returned | T-CTR-01 |
| `/api/v1/saas/health` | None | Hub administrator | — | T-HLT-02 |
| Send-request, inbox and outcome stores | Filtered fields (send); ids (inbox, outcome) | Not exposed by any route | — | T-CTR-01 |
| Logs, diagnostics, spans, metrics, support alerts (to SYS-011, with the item ref) | Names, classes, ids, counts | — | — | T-TEL-01, T-SEC-02, T-HLD-03 |
| Probe state route (test-only) | Two counts | Test harness only, signed-in token | — | T-RFP-02 |
| SaaS mock (test-only) | Synthetic | SM-04/SM-05 for the service identity (Q8) | Never returned by a read; matching offers refused | T-MCK-03 |

The ring-fence probe's webhook door is registered (DC-05: a feature that adds a surface adds it to the ring-fencing test pack): T-RFP-01.

## 2. Residency

| Component | Location | Status |
|---|---|---|
| CON-23, BFF routes, jobs, stores | Workstation/CI; UST Azure Australian region when hosted (F-011) | Australia |
| SYS-017 | Catalogue `residency: "<must be Australia>"` | **Not recorded**: treated as not Australia; sandbox and live refused (T-MODE-03) |
| SaaS mock | Loopback | Australia (mock hub, SIM-MCK-02) |
| Build-time writer | Outside Australia under WVR-002; synthetic only | Waiver |

## 3. Findings for the compliance owner

- **RF-01**: nothing can leave while SYS-017's list is empty and its residency is a placeholder. No change is needed for simulated work.
- **RF-02**: before any product is enabled, the catalogue needs a real residency and approved classes (OI-01, OI-02), and a source reader must apply F-006's rules (DEC-F041-05).
- **RF-03**: Q8 on offers is partial at the mock (DEC-F041-13, accepted); the connector filter is the control.
- **RF-04**: a held send is checked again against a fresh read of its source at delivery (data-model §4.2), so a record made restricted or moved into a ring-fenced scope while waiting is not sent (T-HLD-02).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/041-saas-product-connector/spec.md` | G2 + three G2 conditions | `4a54f5d4722f` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `1b2e5801a998` |
