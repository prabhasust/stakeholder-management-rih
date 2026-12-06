# Privacy and automated-decision assessment (D12): Assistant Connector and AI Controls (F-019)

**Ready for review (G3).** Drafted for the compliance owner, who decides. Triggered by the spec's governance flags (opinion about a person; AI behaviour).

## 1. Personal information

| Data | Class | Where it goes | Kept? |
|---|---|---|---|
| Question text (may name invented people) | treated as `restricted` (A-05) | BFF → CON-11 → SYS-009 | No hub copy; the platform's 90-day retention is F-028's setting (NFR-AI-13, OI-10) |
| Answer text (may name people, from their records) | up to `restricted`; never `opinion` | SYS-009 → BFF → the asking user only | No hub copy |
| Source identifiers and titles | `general` ids; titles take their record's class | BFF → asker; ids to the access log | Access log (F-006 retention) |
| AI query entry (asker, time, outcome, source ids) | `security` | access log; SYS-011 | As F-006, F-008 |
| AI field mode `approvedBy` | `general-personal` | `srih_aifieldmode` | Existing F-005 table |

No new field about a person is added. Hidden-field content (notes, sentiment, stakeholder views, relationship comment) is never given to SYS-009 nor returned, for any user (SF1 OI-03), which is stricter than the Data Classification handling table.

## 2. Automated decisions

None. The assistant answers questions; nothing it returns is saved, sent or acted on by the hub (FR-021). Field modes are Off or Suggest only; Auto is refused (manifest decision 1). Using an answer is always a person's step in another feature (F-020, F-030). `REG-004` (automated decision-making transparency) is a candidate for the compliance owner; this feature makes no decision about a person.

## 3. AI touchpoints

SYS-009 (Copilot Studio, Microsoft-hosted models; radar `adopt`). Inputs: question text only. Outputs: labelled answer with checked sources. Processing location not yet recorded (OI-02): CON-11 cannot leave simulated mode until it is recorded Australia, the permission is approved and a spend cap is in force. The assistant mock calls no model. The build-time content (seed answers) is composed by template from synthetic records (WVR-002 covers any wording).

## 4. Conclusion for the compliance owner

Proposal: no new privacy risk beyond the platform's own processing, which is gated (OI-02) and evidenced only in the sandbox suite (OI-04). Decisions for you: whether `REG-002` (Australia only, AI processing) and `REG-004` apply, and confirmation that the platform retention (OI-10, F-028) meets NFR-AI-13.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/regulatory/domain-overlay-applicability.md` | Unversioned | `fd8752be20b0` |
