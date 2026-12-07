# Connector specification (D11) — CON-16 Consultation and submissions portal

**Feature**: F-037. **Backend**: SYS-023 Consultation and submissions portal (Catalogue v2.7.0). **Status**: Proposal for G3. Labels as in `plan.md`.

## 1. Identity

| Item | Value |
|---|---|
| Connector | CON-16, `connectors/public-sources/` (`createConsultationPortalConnector`) |
| Backend | SYS-023, `kind: public-source`, `pattern: connector`, `acts_as: service`, `data_classes: ["public"]`, `sandbox: none`, `release: R2`, `status: baseline` (**Observed**). Its `purpose` text "Reads consultations and submissions" conflicts with Decision Q1 (OI-02, catalogue owner) |
| Mock | Portal mock `mocks/sys-023-consultation-portal/` (SIM 5.5), built first (CF-17) |
| Contract | `contracts/consultation-portal-mock.openapi.yaml` 1.0.0, read by the connector and the mock. CON-16 uses `getSubmissionReceipt` only |
| Owner | Tech lead (build); architect (design) |
| Consumers | None brought forward: the submissions tracker (FS-R2-05) has no carrying feature (OI-01). Shown working in F-047's integration console |

## 2. Pattern and port

Background connector, in process through `ConsultationPortalPort` 1.0.0. Read only. Stateless.

## 3. Operations

| Port operation | Source call | Requirement |
|---|---|---|
| `readSubmissionReceipt(ctx, receiptId)` | `GET /gov/submissions/{receiptId}` | FR-005 |
| `health()`, `capabilities()` | none | FR-011 |

No lodge, change or withdraw operation exists (FR-006, NFR-INT-13, SIM 5.5 "never called by the hub"). T-OPS-01 asserts it. Consultations are read by CON-15 (Decision Q1).

## 4. Authentication and permissions

As CON-15 §4, with `MOCK-PORTAL-SERVICE-PERSONA`. The portal mock refuses a lodging by this identity with 403 `hub_identity_lodging_refused` and logs it (FR-006, IT-127).

## 5. Data

- **Sent**: `receiptId` in the path only, `public` for sending only (Decision Q3; OI-04 open with the catalogue owner and compliance owner). **Most restrictive handling** (`G2.yaml` `notes`: "Conditions carried to G3 (plan): OI-02 (SYS-023 purpose text and F-045 description change requests, product owner and catalogue owner) and OI-04 (receipt identifier class, catalogue owner and compliance owner) answered before the plan relies on them; until then the most restrictive reading applies."; DEC-F037-16): the receipt identifier is never written to a diagnostic, a log line or an error message, including the portal mock's request log, which redacts it from the path; only the portal that issued it receives it.
- **Read**: `receiptId`, `consultationItemId`, `consultationTitle` `public`; `lodgedAt`, `status` `general`. The submission's text is not read (the portal returns a receipt and status, SIM 5.5).
- **Kept**: nothing.

## 6. Limits and behaviour

As CON-15 §6 (one `limits.ts`), without paging or no-progress rules. Each call's diagnostic carries duration and retry count (CF-11).

## 7. Errors

As CON-15 §7. A receipt the portal does not hold gives `not_found` (FR-005, SIM-CON-04). A malformed `receiptId` gives `bad_data` before any call.

## 8. Modes

As CON-15 §8, with `SYS-023-portal-mock` as the only approved source in the simulation.

## 9. Tests

T-CTR-00, T-CTR-01, T-MAP-01, T-RCP-01, T-RCP-02, T-LDG-01 to T-LDG-03, T-ENG-03, T-FLT-06 (the five fault types for a single read), T-DCF-01, T-RID-01, T-SRC-01, T-MODE-01, T-MODE-02, T-ADDR-01, T-LOC-01, T-SHR-01, T-PRIV-01, T-OPS-01.

## 10. What the simulation cannot prove

No real portal is approved (SIM Q7, OI-03): its receipt format, status values (P-07 is a Proposal), authentication and limits are unknown. Whether a real portal lets a service identity read receipts lodged by a person is unknown. Mock access rules are early warning only (NFR-INT-11).

## 11. Operations and support

As CON-15 §11.

## 12. Certification checklist

As CON-15 §12, plus: the receipt identifier's class is settled (OI-04) before any real call.

## Sources used

See `plan.md` "Sources used".
