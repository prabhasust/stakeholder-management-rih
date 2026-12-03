# Privacy and automated-decision assessment — F-008

**Status:** Ready for review. Sections 1 to 6 drafted by the agent from the spec and plan; sections 7 and 8 are the compliance owner's. Fields only; no real person.

## 1. Feature and purpose

- **Feature and requirement IDs:** F-008; FR-001 to FR-016, FR-021; NFR-SEC-A05, NFR-SEC-L01 to L03, NFR-RF-03.
- **Why information about people is needed:** to record who asked for, approved and used privileged access (FS-ACC-10), and to tell the client's security team which account did a security-relevant action (NFR-SEC-L01).

## 2. Information about people

| Field | About whom | Data class | Work-related only? | Source |
|---|---|---|---|---|
| Event `user` (directory identifier) | Staff (hub users, UST support administrators) | `security` (confirmed under DC-02, 2026-12-01) | Yes | SIM 5.2; spec feedback 1; plan feedback 1 (CHK030) |
| Requester, approver identifiers | UST support administrators; client approvers | `security` | Yes | FR-002, FR-003 |
| Approver identifier and refusal code in a refused-attempt event (**Proposed**, P-16) | Client approvers | `security` | Yes; no reason text | FR-003; stays Proposed until the baseline is changed (CR-F008-04) |
| `door` and `requestId` in an `access.denied` detail | The refused caller | `security` | Yes; a call identifier only, no record content | FR-010; P-17 |
| Request reason (free text) | Written by the requester about a support task | `security` | Yes; must not hold record content (guidance in the request form, F-034) | FR-002 |
| Audit event actor (`userId`) | Staff | `security` | Yes | content type 25 |
| Alert naming a user | Staff | `security` | Yes | SIM 5.2 |

Confirm none is in the prohibited class (FS-DM-07): ☑ (agent finding; compliance owner confirms). No stakeholder (government) person is described in any event: events carry record identifiers only (FR-011).

## 3. Who sees it, and where

| Field | Screens | Search | Reports | Exports | Notifications | AI answers | Logged? |
|---|---|---|---|---|---|---|---|
| Event fields | None in the hub | No | No | No | Alert channel message (F-032) | No | Sent to SYS-011 |
| Elevation record | Report page (F-034) | No | Access report: compliance reviewer only | No | No | No | Yes (steps are events) |
| Reason | Requester's own view; compliance reviewer | No | Access report | No | No | No | Never in an event |
| Audit events | None | No | F-006 "who saw what" | No | No | No (FR-021) | Forwarded to SYS-011 |

## 4. Where it goes

| Store, log, service, connector target or model | Processing location | Retention |
|---|---|---|
| Dataverse tables (ADR-001) | Australia geography | `elevationRetentionYears`, default 7 (D-Q10) |
| SYS-011 security monitoring tool | Client to confirm; must be Australia to enable (FR-027) | The client's tool policy |
| SYS-012 privileged access tool | Client to confirm; same rule | The client's tool policy |
| Mocks (simulation) | Loopback | Destroyed when the run ends |

## 5. Automated-decision relevance

Does the feature score, rank, profile, classify or suggest something about a person? ☑ Yes (conservative, as the spec flags) ☐ No

| Question | Answer |
|---|---|
| What is produced? | An alert in the client's monitoring tool when a rule matches an account's events (repeated denials, administrator reading a restricted record, mass export, elevation start). The hub itself produces no score. |
| What inputs are used? | Security events: type, time, account identifier, record sensitivity, detail codes. |
| The logic, in plain words | Fixed baseline rules (SIM 5.2, NFR-SEC-L03), for example "five access denials by one account in ten minutes". |
| Who enters or confirms the inputs? | Produced by the hub from actions; not entered by a person. |
| Where does a person confirm before anything is acted on? | The client's security team reviews each alert in its own tool; nothing in the hub acts on an alert. |
| What could happen to the person? | A security investigation by the client. |
| How can the result be explained, challenged and corrected? | The alert names the rule and the triggering events (FR-014); the client's incident process (NFR-SEC-S08, out of scope, OI-4). |

The elevation approval check is a rule about an approval, not an assessment of a person; refusing an approval affects access only.

## 6. Individual rights and notice

- Opt-in and opt-out: not applicable (no mailbox or calendar is read).
- User notice updated (NFR-PRV-06): ☐ — staff notice should say security events are sent to the client's monitoring tool. Owner: compliance owner.
- Find, correct and export procedure covers the new records (NFR-PRV-05): ☐ — elevation records cannot be corrected by design (NFR-DAT-02); compliance owner to decide how a correction request is handled.

## 7. Open questions for the compliance owner

| Question | Owner | Answer | Date |
|---|---|---|---|
| Confirm the directory identifier is class `security` under DC-02 | Compliance owner | Confirmed: `security` (CHK030 option 1; plan feedback 1, decided by the compliance owner under DC-02) | 2026-12-01 |
| Confirm the support role list, approver group, maximum, threshold and retention settings are class `general` (CHK032) | Compliance owner | Confirmed: `general` (option 1; plan feedback 1) | 2026-12-01 |
| Does REG-004 apply (register `to_confirm`)? | Compliance owner | | |
| How to handle a correction request for an immutable elevation record | Compliance owner | | |
| Staff notice wording for security monitoring | Compliance owner | | |

## 8. Decision (compliance owner only)

- Obligations that apply (REG IDs):
- Conditions:
- Decision:
- Name and date:
