# Independent review: plan gate

Blocking findings: 2

Pass: 2. Feature F-018, 8 Dec 2026. Reviewed the working tree after plan feedback 1 (not yet committed).
Verdict: **Needs input**. All seven pass 1 blocking findings are addressed. Both findings below need a recorded decision
by a person; neither needs a redesign if the answer is yes.

`spec.md` has not changed since G2 (`check_gate.py --feature 018 --gate G2` and `--baseline` passed, Observed). The file
hashes I recomputed match G3 pack §1 (Observed). I did not lint or parse the OpenAPI file: the coordinator still has to
(P5 open).

## Blocking

- **N1. `data-model.md` §3, DEC-F018-27 (`plan.md` "G2 approval note" 1; G3 pack §5): the plan builds a departure from
  the approved spec before the security lead has decided it.**
  - FR-041 says opt-in records take the same scope and sensitivity rule as capture items. Story 3 sc. 17 tests it. The
    plan labels them `hub-wide` and `general` and builds that as the interim ("built as A").
  - The reason is sound: with FR-041's labels, the move-away-and-back path of pass 1 B1 reads the calendar again. So
    FR-041 and G2 condition R1 cannot both be met as written. Plan feedback 1 ("needs no new approval") does not cover
    this, as the plan itself says.
  - It is a security control and data handling, which DLG-001 does not delegate. The most restrictive interim is option
    C (matching not switched on), not A. The pack's "Built as recommended: no calendar is read" is misleading: under A,
    calendars of opted-in users are read.
  - It also drops these rows out of the access log (`ring-fencing-residency.md`, "Opt-in" row).

  Fix: the owner, as security lead, records yes or no to DEC-F018-27 (not the coordinator), and FR-041 and Story 3
  sc. 17 are noted as amended for this table. Until then, change the interim to C. (FR-041, R1)

- **N2. `data-model.md` §2.2, DEC-F018-15 (`plan.md` decisions table; G3 pack §3): files beyond 20 on one email are
  never stored.**
  - FR-021 requires each kept file attachment to be stored. FR-030 allows no lost attachment beyond FR-024's two
    exceptions. This is a third case, and the spec is not changed.
  - Plan feedback 1 B3 said "No attachment may be lost". Its "not proposed, add by hand" rule (B2) covers people only.
    The table nevertheless marks the cap **Decided** by that feedback.
  - Telling the user to keep the files in Outlook does not store them. The user cannot add them to the interaction in
    this feature.

  Fix: either the product owner and compliance owner record this as an accepted exception to FR-021 and FR-030 in the G3
  approval (and mark it so, not as already decided), or the design lets every storable file be ticked and stored within
  the 60 writes. (FR-004, FR-021, FR-030)

## Worth fixing

- `data-model.md` §2.2 "It fits 4,000" (B2): the sum does not hold at the worst case. Names are cut "as written" but the
  title is only limited to 200 characters. An entry is about 172 characters, not 170, and a title of 200 quote marks
  takes the column to about 4,007 (Inferred). TS-24 would catch it. Cut the title as written too, or drop entries until
  the measured JSON fits, as §2.1 does.
- `test-strategy.md` TS-25: it still expects a two-scope user's records, all five tables, to get the combined scope.
  Say what opt-in rows get, to match the N1 answer.
- `data-model.md` §4: "At any `off` row" the read point is discarded. After `access_changed`, the old read point may
  carry a label the user can no longer read, so it cannot be changed. Say that only a readable one is discarded and any
  other is left unused.
- `threat-model.md` R-08: the residual also covers a user who loses the capture role and gets it back with the same
  scopes. Feedback B1 said any change means "off". List R-08 beside DEC-F018-27 in G3 pack §5 so the security lead sees
  it.
- `capture-bff.openapi.yaml`, `ConfirmRequest.people`: the unquoted description inside `{…}` holds a comma, so YAML cuts
  it at "link" and reads the rest as a stray key (Inferred). Quote it before the lint.
- `data-model.md` §2.2 and contract `confirmCaptureItem`: say what happens when a kept attachment key is not found in
  the message read at confirm. It should refuse and save nothing, not drop the file.

## Pass 1 findings

| Finding | Status |
|---|---|
| B1 older "on" turns matching on | Fixed for the three paths, in TS-14. The label change it needs is N1 |
| B2 columns too small | Fixed; see the title case above |
| B3 change set over 60 | Fixed: 27 + 10 + 20 + 3 = 60. F-016's create writes only the interaction, links and topics (Observed). The file cap is N2 |
| B4 user dropped | Fixed; TS-30 |
| B5 no origin | Fixed |
| B6 retries used up in an outage | Fixed; TS-33 long outage |
| B7 two items | Fixed; one source lock; TS-04, TS-17; DEC-F018-08 |
| W1 real-store owner-only | Fixed; with OI-10, residual R-07 |
| W2 delegation and G3 list | Fixed for DEC-F018-13 and the lists; see N1 for the new DEC-F018-27 |
| W3 `note` type | Fixed |
| W4, W5 state and attachment writes | Fixed |
| W6 contract mismatches | Fixed |
| W7 tests and wiring | Fixed; `getCaptureSettings`, TS-47, TS-34 |
| W8, W9 threats and container view | Fixed |
| W10 cross-references | Fixed |

## Assumed defaults for the approver

| Default | Value | Review note |
|---|---|---|
| DEC-F018-02, -03 | 10-minute tick; matching limits | No objection |
| DEC-F018-04, -06 | 4,000-character notes; hourly after 8 attempts | No objection |
| DEC-F018-07, -10, -11 | Alerts through F-008; reply prefixes; page 25 | No objection |
| DEC-F018-12 | Combined scope, lowest clearance | No objection; opt-in rows are N1 |
| DEC-F018-14 | No Teams library | Proved only in the sandbox |
| DEC-F018-15 | 25 people, 20 files, 27 links | People and links: no objection. Files: N2 |
| DEC-F018-16, -17 | Open is a POST; rate range | No objection |
| DEC-F018-05 interim | Meeting saves need the opt-in | Story 1 sc. 8 Partial |
| DEC-F018-13 interim | No add-in built | FR-039 and saving from Outlook are **not delivered**: no screen can save an email until it is approved |
| Plan assumptions | Hidden-tab timers; seeded opt-in at T − 30 days; `occurredAt` | No objection |

Still for a person at G3: DEC-F018-27 (N1), the file cap (N2), DEC-F018-05, DEC-F018-13, OI-02 and OI-10.

## Checked and found sound

- Pass 1's sound items still hold: no new package, Graph scope, service identity, subscription, stored token or
  background read; clients call only the backend-for-frontend.
- The store's 60-write limit is unchanged in connector and mock (Observed).
- The people column is filled by measuring the written JSON, so it fits.
- Attachment keys must belong to the item and are looked up only in its own message; threat T-24 and TS-21 cover it.
- Storing uses one change set with a fixed document id, so a retry cannot make a second row.
- `docs/architecture/architecture.md` changes stay within §16. No human-owned file outside the F-018 pack changed.
