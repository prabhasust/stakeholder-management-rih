# F-048 Privacy and Automated-Decision Assessment (D12) — draft

**Drafted by the plan agent; the compliance owner decides (DEC-10).** The compliance owner role is held by the
product owner under WVR-001. Nothing here is an approval.

## 1. Feature and purpose

Grows the synthetic pack to Local size and adds name screening. Requirements: FR-001, FR-003, FR-008 to FR-019,
NFR-002. Spec governance flags: "records opinion about a person" = Yes; "regulatory obligation" = Yes (REG-003,
REG-004 To confirm).

## 2. Information about people

| Field | About whom | Data class | Work-related only? | Source |
|---|---|---|---|---|
| Invented name, short name, unit, position, organisation | 40 invented government people, 12 invented Evoenergy accounts | general-personal | Yes | SYN-PPL-01 to SYN-PPL-06 |
| Sentiment ground truth on 150 interactions | Invented people | opinion | Yes, professional language | SYN-SAF-08; SDS §9.3 |
| Opinion fields in 6 filter plants | Invented people | opinion | Yes | SDS §9.6 |
| Test list entries | Invented office-holders under a fictional organisation | general-personal (invented) | Yes | FR-014; D-Q13 |
| **Supplied list entries** | **Real office-holders** (published names and organisations) | Treated as personal information of real people (D-Q8) | Published work roles | FR-015; SYN-SAF-02 |
| Rejected candidate names in a supplied-list build | Invented candidates that resemble a real person | Treated as personal information (Edge case 1) | - | FR-015 |

## 3. Who sees it

- Invented data: anyone with repository access, as for F-003 (SYN-SAF-11).
- A supplied list: only the data designer, on their own machine. No other person or system receives it.

## 4. Where it goes

| Store, service or model | Processing location | Retention |
|---|---|---|
| Repository pack, plants, report, seeds | Repository host (as F-001 and F-003) | Repository lifecycle |
| Supplied list | Process memory on the designer's machine (DEC-05) | For the length of one build; never written |
| Supplied-list build outputs (counts, date, identifier; invented names that passed) | A folder outside any checkout on that machine | The designer's choice; whether to keep them is decided at F-036 (A-03) |

## 5. Automated-decision relevance

| Question | Answer |
|---|---|
| What is produced | An accept or reject outcome for each *invented* candidate name |
| Inputs | The candidate and the list entries |
| Logic | The closed rules of FR-009 to FR-011; no scoring, no model |
| Effect on a real person | None. No decision is made about a real person; their name is used only to reject look-alike invented names |
| Human confirmation | Real screening is checked at F-036 (Manifest decision 5) |

Synthetic sentiment is about invented people only. No automated decision about a real person is made.

## 6. Rights and notice

No information is collected from a real person. Published office-holder names are used only to exclude them from
invented data (privacy by design, REG-003). Whether REG-003 or REG-004 applies, and how, is the compliance
owner's decision.

## 7. Controls

The supplied list is used only in memory and never written. The build refuses it in the pipeline or inside a
checkout. Rejected candidates are never output with a supplied list. Outputs stay outside any checkout. The
committed pack uses the test list only (FR-014, FR-015, FR-020; `threat-model.md` TM-F048-01, 02, LT-F048-01 to 06).

## 8. Questions for the compliance owner (DEC-10)

The product owner, who holds the compliance owner role under WVR-001, decided DEC-10 on 2026-12-01 (`review/plan-feedback-1.md`).

| Question | Recommendation | Answer | Date |
|---|---|---|---|
| Does the F-003 D12 cover the larger volume of invented opinion fields? | Yes: same kinds, more records. Note the volume in F-003's record | Decided: the F-003 assessment is updated as drafted in §10 (same kinds, 150 interactions instead of 18 items) | 2026-12-01 |
| Does screening against a supplied list of real names need its own D12 entry? | Yes, as this document §2 to §7 | Decided: yes, its own entry, §9. It is **not in force in this build**, because no real list is used (Manifest decision 5). It applies when a supplied list is first used | 2026-12-01 |
| Which of REG-003 and REG-004 apply? | REG-003 applies (privacy by design); REG-004 for the owner | Not decided in feedback 1; stays with the owner for the entry in §9 | Before a supplied list is first used |
| Is OI-01 (linking) acceptable until F-036? | Yes; no supplied-list output leaves the designer's machine | Stays open as OI-01; the supplied-list report now carries one total of rejections (D-G3-5) | F-036 G2 |

## 9. Separate entry: screening against a supplied list of real names

**Status: not in force in this build.** No real list is used while Manifest decision 5 stands; every F-048 build,
committed or automated, screens against the invented test list or an invented stand-in made at test run time. This
entry applies from the first time a person supplies a real list on their own machine (FR-015).

| Item | Entry |
|---|---|
| Purpose | Keep invented names from matching real, current or recent ACT office-holders (SYN-SAF-02) |
| People affected | Real office-holders on the list; they take no part and receive no notice |
| Information | Published names and organisations. Treated as personal information (D-Q8) |
| Handling | Read once into memory on the designer's own machine, never written, copied or printed (FR-015). Counts, list date and a 16-character identifier only; one total of rejections, no count for each form (D-G3-5). Age warning with a date and an age, never a name (D-G3-2) |
| Effect on a person | None; no decision is made about a real person (§5) |
| Controls | §7; `threat-model.md` TM-F048-01, 02, 08, LT-F048-01 to 06; TS-15, TS-18 to TS-20, TS-23 |
| Condition before first use | The compliance owner records which of REG-003 and REG-004 apply, and where the designer's machine must be (plan DEC-05, an Australian machine only) |
| Decided | Product owner as compliance owner, 2026-12-01 (DEC-10): a separate entry, not in force until a supplied list is first used |

## 10. Update to the F-003 assessment

Drafted for the F-003 record, which F-048 does not edit (it is another feature's file; the update is applied when a
person next opens that record, and is a gate condition for G5):

- Invented people: 40 government people and 12 Evoenergy accounts (was 3 people).
- Sentiment ground truth: 150 interactions (was 18 items) and 6 opinion fields in filter plants. Same kinds, same
  invented-people-only and professional-language rules (SYN-SAF-08).
- New input: a supplied list, assessed separately in §9.
- No new category of personal information about real people is held by the hub or the repository.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/048-local-data-pack-at/spec.md` | Plan feedback 1 | `f53cef76efd6` |
| `specs/003-synthetic-data-pack-and/privacy-assessment.md` | F-003 | `0a39fd2d8176` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
