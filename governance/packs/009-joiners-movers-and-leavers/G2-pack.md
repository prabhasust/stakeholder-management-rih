Ready for review

# G2 pack — F-009 Joiners, movers and leavers — prepared by agent for human review (round 3)

Addressed to the product owner (also security lead and architect under waiver WVR-001).
**Hold**: by the product owner's note in `features.yml` (2026-12-03), this spec is held at its gate until F-006 merges. F-007 merges before F-009's plan starts. The coordinator then sets F-009's `depends_on` to [F-004, F-006, F-007, F-008].

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/009-joiners-movers-and-leavers/spec.md` | `78b6708d75b20f50b021a5f7db590512d4a17efed9fcc5c3d9d4d50c85d95a4c` |
| `specs/009-joiners-movers-and-leavers/checklists/requirements.md` | `c02cdf3e8d14d4b1d40e83054089f7338422df7d5c787e130d75812266700430` |
| `specs/009-joiners-movers-and-leavers/clarifications-pending.md` | `7fc90c58f28c4e812a8c8b495dd2b4eab00bc03cacb849bc5e794c0dd34fb916` |
| `.specify/feature.json` | `5b5891189462f97682890fee65d1b0903b9404484cfae228dc19032cfb7f72d6` |

These hashes come from `check_gate.py --hash`, run after the last edit to each file. Supporting (not for approval): `review/impact.md`.

## 2. Summary in five lines

- Hub access follows directory group membership and account state automatically, within one hour, whatever token the user holds (FS-ACC-09, NFR-SEC-A04; Q1 decided A). The spec has 6 stories, 29 FRs, 3 NFRs and 13 SCs.
- Access fails closed when membership is not confirmed within the hour (Q2 decided A). After 30 minutes of a pick-up outage the hub sends one `flow.failed` event, and F-008's existing "Flow failure" rule raises the alert. F-008 is unchanged. An F-012 support alert, if the pick-up is an F-012 job, also fires at most once per outage (feedback 2, Blocking 1 option (i); 30 minutes is Q6, assumed).
- **New, feedback 2 Blocking 2 option (a)**: a UST support administrator reaches business records only while F-008's active-elevation check says yes, within its scopes and levels. Access ends at the approved end with no one-hour delay, even when removal fails. F-009 proves IT-24, IT-36 and IT-74 end to end (FR-026 to FR-029, Story 6, SC-013).
- A mover loses the old scope's records and documents (Q5 decided B). A leaver's or mover's records stay unchanged (Q3 decided A). The joiner starts from F-004's `no_hub_group` account (feedback 1, Blocking 1 (b)).
- Support-group membership is `security`. By default (Q7, assumed) it passes only from the privileged access mock to the identity mock, and CON-01 never reads it, so SYS-001 stays within its approved class.

## 3. Trace coverage

**Observed**: every baseline id cited in `spec.md` has a row in its Scope coverage table.

| Status | IDs |
|---|---|
| Covered | FS-ACC-09, FS 2.1, FS 2.2, FS-DM-08; NFR-SEC-A04, A11, L01, L02, D07; NFR-AVL-11; NFR-ARC-10; NFR-INT-03, 06, 09, 10, 11; NFR-UX-01, 09; CON-01 row (schedule); SIM 5.16; SIM-RT-01, 03, 04, 06, 07, 08; SIM 7.2 (`identity.change`, `pam.request`); SIM-MCK-04 to 07, 15; SIM-M365-01, 03, 04, 05; SIM section 13; SIM-CON-04, 05, 08; SIM-DAT-01 to 03, 10; IT-02, IT-03, IT-04, **IT-24, IT-36, IT-74**, IT-115; SYN content type 24, SYN 5.3, SYN 9.3, SYN-PRN-02, 07, SYN-TIM-01, SYN-SEED-01 to 05, SYN-KEY-01, 04, 06, SYN-CHK-15, 16, SYN-GEN-06, SYN-SAF-01, 09, 10 |
| Covered in part | FS section 4, FS-ACC-01 to 04 (the access model itself: F-006); FS-ACC-07 (folder permissions: F-007); **FS-ACC-10** (lifecycle and report: F-008); NFR-SEC-A03, **NFR-SEC-A05**, NFR-SEC-A13; NFR-SEC-L03 (the rules themselves: F-008); NFR-DAT-09 ("reassigned": F-031 proposed); NFR-RF-01; NFR-RF-03 (UST support administrators covered; shared-service administrators: F-008 OI-2); **SIM 5.3** (the mock itself: F-008); SYN 6.3 C7 |
| Out of scope | FS-DQ-03 (F-031); NFR-SEC-A08 (client process, F-036); IT-60 (Release 2); SYN 6.3 C8 (F-044) |

Changes from round 2: IT-24, IT-36, IT-74, FS-ACC-10, NFR-SEC-A05 and SIM 5.3 added. NFR-RF-03 now covers UST support administrators. NFR-SEC-L03 is now met through F-008's existing rules.

## 4. Review results

- **Observed**: all 16 items in the requirements checklist are ticked. Iteration 4 notes the new FRs and scenarios.
- **Observed** (grep): `spec.md` has 0 `[NEEDS CLARIFICATION]` markers and 11 `(assumed - pending review)` marks. Six are for Q6: its session note, Clarifications, Story 4 scenario 6, FR-025 (twice) and SC-011. Five are for Q7: its session note, Clarifications, FR-027, A-05 and its table row. `clarifications-pending.md` ends `assumed=2 open=0`.
- **Observed**: in this session, `check_gate.py --baseline` and `--gate G1` passed.
- **Observed**: independent review pass 2 (`reviews/spec-review.md`) found 2 blocking items and 3 worth fixing. All are addressed; see section 6.
- **Not run**: a third independent review and the traceability script.

## 5. Decisions and open questions

Decided by the product owner. G2 feedback 1: Q1 A, Q2 A, Q3 A, Q4 A, Q5 B, Blocking 1 (b), Blocking 2. G2 feedback 2: Blocking 1 option (i), Blocking 2 option (a).

Assumed defaults (not a person's decision):

| Question | Default applied | Why | If another option is picked |
|---|---|---|---|
| Q6 How long a pick-up outage lasts before the `flow.failed` event is sent | 30 minutes; a setting whose value must be less than one hour | Leaves 30 minutes to act without alerting on one slow or throttled read. Feedback 2 restates the number but does not confirm Q6 | Only the number in FR-025, Story 4 scenario 6 and SC-011 changes |
| Q7 Does CON-01 read support-group membership? | No; the support-group change passes only between the two mocks (A-05) | SYS-001 is approved for `general-personal` only. Access is decided by F-008's check, not the group | B: the catalogue owner adds `security` to SYS-001 first; FR-012 and FR-027 add the read |

Assumptions: A-01 (F-006 supplies the mapping; check it against F-006's approved spec before approving). A-02 (reused parts, Observed, now including F-008's check and the `pam.request` step; tech lead, G3). A-03 (scopes Network and Retail-facing). A-04 (a disabled account's earlier token is refused as "not signed in"; G3). A-05 (Q7).

Plan items, named and not satisfied: PI-01 (the record, scope and sensitivity of a `permission.change` event), PI-02 (the fields of the `flow.failed` event; one F-012 alert per outage), PI-03 (who supplies `adminRole=support_admin`). The architect decides these at G3.

Actions for a person (`review/impact.md`):
- **Coordinator**: set F-009 `depends_on` to [F-004, F-006, F-007, F-008].
- **Product owner**: add P-01 to F-031. P-03 is for F-032 later.
- **Register owner**: P-04 for `Directory.Read.All`.
- **Catalogue owner**: act only if Q7 is answered B.

## 6. Changes since last review (round 2, not approved)

| Feedback item | Where it is applied |
|---|---|
| Blocking 1, option (i): one `flow.failed` event; F-008's "Flow failure" rule; F-012 relation | FR-025 (rewritten: mechanism, detail keys, once per outage, setting, F-012); Story 4 scenario 6 (rewritten), new scenario 7; SC-011; Key Entities ("Late pick-up event"; "alert route" removed); Dependencies (F-008 row; F-012 row); Data and classification; SYS-011 touchpoint; NFR-SEC-L03 row; Terms ("outage") |
| Blocking 2, option (a): support-group change in the identity mock; admit and refuse through F-008's check; IT-24, IT-36, IT-74 | New FR-026 to FR-029; new Story 6 (7 scenarios); new SC-013; FR-019 item 10 and FR-020 (pack data); FR-021 (answer key, SYS-012); FR-001 (exception); Edge Cases (leaver during an elevation; check cannot answer); Actors; coverage rows FS-ACC-10, NFR-SEC-A05, NFR-RF-03, SIM 5.3, IT-24, IT-36, IT-74, SIM 7.2, SIM-MCK-06/15 |
| Blocking 2: elevation exempt from the hour | FR-007 (Exemption), FR-028, NFR-001 |
| Blocking 2: support-group exchange is `security` | FR-027; Data and classification; new SYS-012 to SYS-001 mock touchpoint; Q7 and A-05 for the catalogue gap |
| Blocking 2: add F-008 to dependencies | Dependencies line [F-004, F-006, F-007, F-008]; `review/impact.md` |
| Worth fixing: FR-011 group by identifier; event fields | FR-011 (identifier; F-008 value rule; PI-01) |
| Worth fixing: re-arm rule in FR-025 | FR-025 "Once per outage" |
| Worth fixing: SC-010 slow and duplicate modes | SC-010 limited to down, throttled beyond the retry limit, bad data and stopped pick-up |

## 7. Agent self-check

- A1, A4 and A6 were followed. Only baseline versions listed in the manifest were used (`--baseline` passed). The client's name in SIM 5.3 and FS-ACC-10 is not repeated; the spec says "the client".
- No human-owned file was edited. Files written: `spec.md`, `clarifications-pending.md`, `checklists/requirements.md`, `review/impact.md` and this pack. F-008 and F-012 are unchanged. `features.yml`, the permission register and the catalogue are left for a person.
- The specify list in `prompts/author-self-check.md` was applied:
  - The coverage table lists every cited id, including the new IT-24, IT-36 and IT-74.
  - Numbers are restated: 30 minutes, one hour, the detail value rule, HTTP 429, and two support administrator accounts in the seed.
  - Touchpoints are named by `SYS-`/`CON-` id (SYS-012/CON-14 added).
  - The AI flag stays Yes, with an E09 check.
  - Q7 is in `clarifications-pending.md` with options and a default.
- Assessments triggered before G3: ring-fencing and residency (D14, now including elevation access), connector and mock specification updates (D11, now including the support-group change), E09 check, cost model (D13).
- Stop events: none. INJECTION-SUSPECT: none.

## 8. Recommendation (the agent's, not a decision)

Confirm or change Q6 and Q7. Once F-006 has merged, check A-01 against F-006's approved spec, then approve G2.

Waiting for human decision on G2.
