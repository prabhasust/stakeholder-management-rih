# G02 conflict report (draft) — SYS-018 approved data classes against FS-ASK-05 "same answer"

Ready for review

**Decided 2026-12-08** (`spec-feedback-1.md`, B1): option A, by the product owner at the spec gate, architect consulted. Option B (catalogue change) or C stays open for a later decision by the catalogue owner. Sections 3 to 5 below are the report as first written, kept as history.

Feature: F-029 (`specs/029-assistant-interface-for-other`). Prepared 2026-12-08 by the spec author, with no person available. This report does not choose. It follows the F-028 precedent (`specs/028-ask-in-plain-english/review/G02-NFR-DAT-10-vs-D7.md`): an interim, most-restrictive default is applied in the spec and marked **(assumed - pending review)**, and the conflict stays open for its owners.

## 1. The two sources

| Source | Text (quoted) |
|---|---|
| FS-ASK-05 @ FS v1.5 | "The assistant shall be available inside the hub, in Teams and in Microsoft 365 Copilot." Acceptance: "Same answer quality in each." |
| IT-16 @ SIM v1.5 | "Assistant in Teams and Copilot ... Same answer in each place" |
| NFR-INT-08 @ NFR v1.5 | "A connector shall send a field to a target only if that target is approved to receive its data classification, and shall refuse a target whose processing location is outside Australia." |
| Catalogue SYS-018 (`integration-catalogue.yaml` v2.7.0) | `data_classes: ["general", "sensitive"]` ("classes that MAY be sent to or read from the system") |

## 2. Why they conflict in practice

Answers about government stakeholders name people and their roles, which is `general-personal` (Data Classification and Privacy Standard v2.4.0: "Work details of a person"). Some answers draw on `restricted` records the user may open. SYS-018 is approved for neither. If NFR-INT-08 is applied with the catalogue as it stands, most answers cannot go to Microsoft 365 Copilot and the "same answer" of FS-ASK-05 and IT-16 fails for them. If the same answer is sent, NFR-INT-08 is broken. **Inferred**: the catalogue list may be an oversight (most other Microsoft systems list `general-personal` explicitly), but this report does not assume so.

## 3. Interim applied in the spec (not a decision)

Option A of Q1: the data-class rule applies; a reply carrying a class not approved for SYS-018 is replaced by one fixed "ask in the hub" message (FR-007). It weakens no control and is reversed by a catalogue change.

## 4. Options for the owners

| Option | What changes |
|---|---|
| A (interim) | Nothing more; parity holds only for `general` and `sensitive` answers |
| B | The catalogue owner adds `general-personal` for SYS-018, with a D12 privacy note; restricted answers still return the message |
| C | The catalogue owner adds `general-personal` and `restricted`; full parity; needs the security lead and compliance owner |

## 5. Owners and due

Product owner with the architect (catalogue owner); security lead and compliance owner consulted for B or C. Due before G5. Proposed line for `governance/open-items.md` (left for a person to place, with the formal G02 record under `governance/stops/` if the owners want one): "F-029 OI-01: SYS-018 data classes against FS-ASK-05 / IT-16 — interim option A — product owner, architect — before G5."
