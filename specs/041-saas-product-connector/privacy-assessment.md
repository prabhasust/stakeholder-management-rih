# Privacy and automated-decision assessment (D12): SaaS Product Connector (F-041)

**Status**: Draft for the compliance owner, who decides. Triggered by the spec's governance flag "Sends anything to a person or system outside the organisation" (DC-14 disclosure). **Source**: DC-01 to DC-03, DC-06, DC-09, DC-13, DC-14; constitution P8, P19; spec Data and classification table.

## 1. What personal information is involved

| Data | Class | Where it goes | Basis |
|---|---|---|---|
| Linked stakeholder reference (`linkedStakeholderRef`, `GOV-…`, invented people) | `general-personal` (Proposal, OI-01) | Read from the mock only; **never sent** | Never-sent set in code (data-model §3) |
| Requesting user's id (`requestedBy.userId`, seeded users) | `general-personal` | Stays in the hub (send request, in memory) | P19 accountability |
| Seed access fields (responsible person, permitted viewers) | `general-personal` | Seed metadata; never sent | SYN-SEED-02 |
| Opinion filter plants (invented people) | `opinion` | Never sent (hard deny) | SYN §9.6 |

No `opinion` is stored or sent by the hub. No `prohibited` data is generated (SYN-SAF-09).

## 2. Disclosure to a third party (DC-14)

- With SYS-017's approved list empty (Q1 option C), **no field at all is sent**; every send is refused before any read (T-SEND-01).
- Even if a person later records `general`, the linked stakeholder reference stays unsent until the compliance owner decides its class and whether it may be sent (OI-01). That is a code change with review, not a setting.
- No product is named and none is approved (`status: not_approved`); sandbox and live are refused while residency is a placeholder (OI-02).

## 3. Automated decisions (DC-09)

None. The feature scores, ranks or profiles no one and records no opinion. The webhook outcome is a technical result about a record, not about a person. No AI runs in the hub, connector or mock. Synthetic text in the seed is written at build time under WVR-002.

## 4. Minimisation and retention

- Outcomes keep event id, record id, change time and result only; no record content (FR-008).
- Send requests keep only fields that passed the filter, and the source's classification for the re-check.
- A support alert for a held or unsent item carries the item ref (an identifier), never a field or a person.
- All held in memory in this build; nothing survives a stop. Retention for a hosted store is decided with DEC-F041-06.
- Logs, diagnostics and telemetry carry names, classes, ids and counts, never values.

## 5. Decisions for the compliance owner

| ID | Question | Recommendation |
|---|---|---|
| PA-01 (OI-01) | Class of the linked stakeholder reference; may it ever be sent? | `general-personal`; not sent until a named product's purpose is approved |
| PA-02 (OI-01) | Record `general` for SYS-017? | Not until a product is named (keeps nothing leaving) |
| PA-03 | REG-001, REG-002, REG-003, REG-009 applicability (spec governance flag) | Record against `domain-overlay-applicability.md`; this plan's controls are FR-010, FR-011 and the never-sent set. **Source**: that register (2.4.0) already marks ring-fencing, data sovereignty and privacy by design **Applies** for the product, and REG-009 a "never" rule. The compliance owner records whether that settles this feature's decision |
| PA-04 (DC-02) | Approve the data classes of the spec's "Data and classification" table | Approve as proposed |

PA-01 to PA-04 are **due before G3** (plan feedback 1): the gate will not pass until each is recorded, or the product owner moves its due gate in writing. Nothing can be sent meanwhile.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/041-saas-product-connector/spec.md` | G2 + three G2 conditions | `4a54f5d4722f` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `1b2e5801a998` |
