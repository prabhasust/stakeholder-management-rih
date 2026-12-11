# Privacy and automated-decision assessment (D12): Administration (F-034)

**Needs input** (compliance owner). A draft. **The compliance owner decides; this agent does not.** It was triggered by the spec's governance flag "Scores, ranks, profiles or records opinion about a person": working out "active" records whether each pilot user opened the hub in a week (FR-021, FR-022).

## 1. What personal information the feature handles

| Data | About whom | Class | Where | Who sees it | Purpose |
|---|---|---|---|---|---|
| Weekly activity mark: week, directory object id, mark kind ("held a business role" or "opened") | Hub staff (pilot users) | general-personal | `srih_weeklyactivity` (Dataverse, SYS-006) | Nobody through a screen or door; counted only | "N of M pilot users active" (FS-ADM-03, FS §11 Use) |
| Manual measure result "who checked" | The person who checked an answer or ran permission tests | general-personal | `srih_measureresult` | The hub administrator; the compliance reviewer through the log | FS §11 six-week question and permission tests |
| Change log entry: acting administrator | Hub administrators | security | F-006 access log | The compliance reviewer only | NFR-SEC-L01 |
| Access-report entries: requester and approver ids | Support staff and client approvers | security | F-008 (shown, not held) | The compliance reviewer only | FS-ACC-10 |

No opinion, score or rank about a person is shown or kept. No automated decision about a person is made: the usage figures are counts, and no person is named or acted on.

## 2. Necessity and minimisation (NFR-PRV-02, DC-06, constitution P8)

- **Grain:** at most two activity marks per user per week, one per kind, created and never changed. No field holds the time, the number of opens, the pages, the device or the IP address. The store's own creation time exists on every row, as on any Dataverse row; the hub reads it nowhere. A coarser grain cannot give "N of M" for a week, because a distinct count needs the user.
- **Readers:** no user token can read the rows. Counts come back as numbers only.
- **Purpose:** the rows are used for nothing else (FR-022). No door, report or AI source reads them, and T-AUSE-09 checks this.
- **"Who checked":** a free-text name typed by the administrator, 1 to 200 characters.

## 3. Retention (open)

**DEC-F034-07:** how long weekly activity marks and manual results are kept is **not decided**.
- No approved source sets it.
- In simulated mode nothing is deleted (synthetic data only).
- **The compliance owner decides before any sandbox run, G7 at the latest.** The plan does not claim a retention rule is met.
- The pilot review (NFR go-live step 10) needs the weeks of the pilot to be kept until the review. This is a constraint for the decision, not a number chosen here.

## 4. Transparency

- Pilot users should be told that the hub records, per week, whether they opened it, for the usage measure.
- Telling them is a product-owner and client action (the pilot's notice to staff), not a screen in this feature.
- **Proposal:** the product owner adds one sentence to the pilot notice. Owner: product owner, before any sandbox run.

## 5. Risks for the compliance owner

| Risk | Rating (proposed) | Control | Residual |
|---|---|---|---|
| A record of who opened the hub each week is monitoring of staff use | Medium | Week-level marks; no reader; purpose bound (T-AUSE-09) | Accepted only by the compliance owner |
| The store's creation time on an `opened` mark shows when a person first opened the hub that week, to someone with direct store administration | Low | No hub door, query or report reads it; the real store's roles give no user read of the table | For the compliance owner with the retention decision |
| "N of M" in a tiny pilot lets the administrator guess who was inactive | Low to medium | No names or split | Residual R-34-02 |
| A typed "who checked" name in the log | Low | Administrator and compliance reviewer only | — |

## 6. Regulatory candidates

`REG-001` (ring-fencing on the totals surfaces) and `REG-003` (privacy by design for usage tracking) are candidate rows (spec governance flags). The compliance owner decides whether and how they apply.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/034-administration/spec.md` | G2-approved | `b3e4a85065f0` |
| `governance/standards/data-classification-privacy-standard.md` (DC-05, DC-06) | 2.4.0 | `d4356d34f448` |
| `governance/baseline/nfr-spec.md` (NFR-PRV-02) | v1.5 | `aa7beebf95af` |
