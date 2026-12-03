# Privacy and automated-decision assessment — F-006 Access model (D12)

**Ready for review (G3).** Drafted by the agent; **the compliance owner decides**. Triggered by the spec's governance flag "records opinion about a person" (F-006 decides who sees opinion fields and logs each return of one) and by the new log of who read what, which is information about hub users. Candidate obligations `REG-003` (privacy by design) and `REG-004` (automated decisions, To confirm); this assessment does not decide whether or how they apply.

## 1. What personal information the feature touches

| Information | About whom | Class | New? | Where held | Kept how long |
|---|---|---|---|---|---|
| A user's roles, scopes, clearance, column profile | Hub users | `general-personal` (P-04, **Decision** G2) | Worked out per request from the token; not stored | Process memory for one request | One request |
| Access log entry (user id, time, action, records read, count, field names, receipt, `adminRole=`) | Hub users | `security` | New | `srih_accesslogentry` (Dataverse, Australia geography) | At least 7 years until the compliance owner decides (A-07, NFR-DAT-03) |
| The acting user on an entry (`actingUser`, the token's object id), including a refused user who holds no role (plan feedback 1, item 2) | Hub users, and people who hold no role | `security` | New | `srih_accesslogentry`, written by the backend service identity | As the entry |
| Access report export (paged, reviewer only; ids and counts, no field value) | Hub users | `security` | New flow | Leaves the hub as a file the reviewer keeps; where it is kept and for how long is for the compliance owner | Compliance owner (A-07) |
| Held move of a Document (`srih_incompletemove`: document id, old and new scope and level, request id) | None (no personal information) | `general` | New | Dataverse | Until F-007 completes it |
| Security events (same facts, no field value; including `admin.action` for a repair) | Hub users | `security` | New flow | F-008's port; destination decided by F-008 inside the client environment | F-008 |
| Opinion fields (notes, sentiment, stakeholder views, relationship comment, assessment ratings and comment) | Stakeholders | `opinion` | Existing (F-005); F-006 decides who sees them | Dataverse | F-005 |
| Seeded hub users and answer key | Invented people only | test-only | New in the pack | Repository | With the code |

No government or financial identifier, health record or personal contact detail is added (FR-024, DC prohibited class).

## 2. Necessity and minimisation

- Logged reads are limited to the three cases of Q1 (restricted, ring-fenced, opinion-field returns); other reads are left to Microsoft 365 audit (FS-ACC-08 split). One entry per request (D5), not per record.
- Entries hold identifiers and field **names**, never values (FR-017, DC-08, BE-20).
- Access attributes are not stored; the impact preview returns totals only, from count-only queries, and in production no user count at all (`null`; the directory is never called) (R-12).
- A malformed table or id in a refused read is written as `invalid:<length>`, so a caller cannot put text into the log (AM-15).
- Every id of a logged read is held (linked entries). That is more complete, and it is also a larger record of what each user read; it is bounded by Q1's three cases and held reviewer-only.
- Receipts are visible to the compliance reviewer only (FR-038).

## 3. Automated decision

The access decision is automated: it decides, for each request, whether a hub user may see or do something. It does **not** score, rank or profile a stakeholder, and it decides nothing about a stakeholder's treatment. Its inputs are the client's own rules (settings supplied by compliance, FS-ACC-11) and the user's directory groups. A refused user can see that they were refused (403 or 404) and ask their administrator; the reason dimension is held for the compliance reviewer (receipt). **Proposal**: the compliance owner records whether REG-004 applies to access-control decisions about staff; the agent does not decide it.

## 4. Risks and controls

| Risk | Control | Test |
|---|---|---|
| Log becomes a surveillance record of staff | Q1 limits; reviewer-only; log reads logged (FR-030) | T-LOG-02, T-LOG-09 |
| Opinion values leak via log or events | Names only | T-LOG-04 |
| Retention longer than needed | A-07 decided by the compliance owner | Open item (below) |
| The export becomes a bulk copy of who read what | Reviewer only, every page logged and sent as an event, at most 10 calls a minute | T-EXP-01, T-EXP-03 |
| The wrong person is named as the actor | `actingUser` only from the verified token | T-LOG-10, T-INJ-01 |
| Over-broad access to opinion fields | Column-profile holders are a setting (Q3 placeholder) | T-MASK-01, T-MASK-02 |

## 5. Decisions for the compliance owner (none is marked decided)

| Item | Recommendation | Gate |
|---|---|---|
| Retention of access log entries (A-07) | At least 7 years, as change history (NFR-DAT-01), until decided | Before G7 |
| Where an exported access report is kept and for how long | Decide with A-07; the hub does not store the file | Before G7 |
| Whether REG-004 applies to access decisions about staff | Record a decision; the agent recommends "not an automated decision about a stakeholder" | G3 |
| Column-profile holders (Q3 placeholder) and hidden fields (FS O3) | Client compliance supplies the real rules | Before client release (G7) |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/006-access-model/spec.md` | G2-approved; 3 sentences added after plan feedback 1 | `96fd3dc3aafd` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/regulatory/domain-overlay-applicability.md` | 2.4.0 | `fd8752be20b0` |
