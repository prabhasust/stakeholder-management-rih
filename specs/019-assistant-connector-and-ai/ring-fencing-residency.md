# Ring-fencing and residency assessment (D14): Assistant Connector and AI Controls (F-019)

**Ready for review (G3).** Drafted for the compliance owner. Placeholder scopes Network and Retail-facing (A-02).

## 1. Surfaces added

| Surface | What can be seen | Rule applied |
|---|---|---|
| `POST /api/v1/assistant/questions` (the assistant door) | answer text, source titles and links | assistant trimming + hub source check (SCK-01 to SCK-07) with F-006's one decision, as the user |
| `GET /api/v1/ai/switch`, `GET /api/v1/ai/field-modes…` | configuration only (`general`) | hub role needed |
| AI query entry | source ids (security class) | F-006 / F-008 controlled views |

## 2. Same rule on every surface (P7, DC-05)

The assistant door uses F-006's decision for every source; a record a user cannot open on a screen cannot be cited to them. Fail closed: not found as the user = access failure; a missing `ai.enabled` = AI off. No kept reply. The door is added to F-043's Retail-side probe and F-006's ring-fencing test pack (FR-034, T-RFP-01). Simulated results are early warning only (CF-21); evidence that the real assistant trims comes from the sandbox suite (OI-04), which A-11 holds back until a cap is in force (OI-09).

## 3. Residency

| Component | Location | Status |
|---|---|---|
| BFF, CON-11 | workstation / CI; Australian region when hosted (F-011) | Australia |
| SYS-009 and its models | **not recorded** (catalogue placeholder; MS-27) | blocks sandbox and live (FR-015) |
| Assistant mock | loopback | no hub data |
| Logs | as F-006, F-008 | Australia |

## 4. Findings

1. SYS-009 residency must be recorded by a person before any sandbox use, and data movement across regions confirmed off for the agent's environment (OI-02, MS-27; plan feedback 2 item 12). Both are connector sandbox conditions, each recorded with who set it and against which entry (`data-model.md` §12).
2. Hidden-field content excluded for every user (stricter than DC handling; widening needs the catalogue owner and compliance owner).
3. NFR open item N2 stays open until the sandbox proof (OI-04).

## 5. Compliance owner's decision

Pending: accept the assessment, and decide `REG-001` and `REG-002` applicability for the assistant surface.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `1b2e5801a998` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
