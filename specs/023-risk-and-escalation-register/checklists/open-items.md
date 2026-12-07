# Open items at plan stage — F-023 Risk and escalation register

Items no approved source decides. Each open one has options, a recommendation, an owner and the gate by which it is
decided; none is marked as satisfied. Full context: `plan.md` "Decisions and waivers".

## Open

| ID | Question | Options | Recommendation | Owner | Decided by |
|---|---|---|---|---|---|
| DEC-F023-03 | Owner rule as written: a user holding only SRIH Relationship Owner is refused as owner? | as written; add a risk edit right to Relationship Owner (CR to F-006) | As written | product owner | G3 |
| DEC-F023-04 | Soft delete and archive are one store action (`state = archived`), no restore; an archived risk takes no change? | one action; two states (F-005 change) | One action | product owner | G3 |
| DEC-F023-06 | Message wording, `contracts/risk-screens-ui.md` UI-06 | accept; amend | Accept | product owner | G3 |
| DEC-F023-09 | Required fields at create (FR-001) | title, category, likelihood, consequence, owner required, description and actions optional; all required | As the spec proposes | product owner | G3 |
| DEC-F023-10 | The 16 named risks of FR-026 item 3 | as written; amend | As written | product owner | G3 |
| DEC-F023-11 | Reopen a closed risk? | not in this build; add a door | Not in this build | product owner | G3 |
| DEC-F023-12 | Register order after "escalated first"; list cap | rating high→low then title, cap 1,000; other order | As proposed | product owner | G3 |
| DEC-F023-14 | Approve CR-F023-05 (F-014's `category` list leaves out risk categories)? | approve; reject (risk categories appear in F-014's list) | Approve | product owner | G3 |
| OI-F023-01 | Dataverse recalculates `srih_rating` inside a `$batch` change set? | yes; no → backend writes rating by a further CR | Test in sandbox | architect (a person runs sandbox) | before G5 |
| OI-F023-02 | Security role with create and read only on the history and event tables | confirm in sandbox; require changes | Confirm | architect; security lead | first sandbox run |
| OI-F023-03 | D14: surfaces and the event hand-off meet FS-ACC-03, FS-ACC-04 | confirm; require changes | Confirm. Interim default as F-051's (plan feedback 1) | compliance owner; security lead | flagged for the compliance owner; before G7 at the latest (**Proposal**) |
| OI-F023-04 | Rating is not profiling (REG-004); history as evidence (REG-007) | confirm; require changes | Confirm | compliance owner | before G5 |
| OI-F023-05 | F-032 plan carries: read events, re-decide recipients at delivery, check each event against its risk, no mute, own delivery state | carry at F-032 G3; add a guard in F-023 | Carry | product owner (F-032) | F-032 G3 |
| OI-F023-06 | E09: agent-written pack text logged in writing audit and screened | check the provision now and the text when written; hold G3 until text exists | Provision at G3, text at G5 | reviewer | G3 and G5 |
| OI-F023-07 | Proposed glossary terms | accept; amend | Accept | glossary owner | G7 batch |
| OI-F023-08 | P-01: the client supplies the matrix | client supplies; product default | Client supplies | product owner | before F-036 |
| OI-F023-09 | Base, with F-051, merged into this branch | merge before tasks are approved; wait to G5 | Merge first (plan feedback 1) | coordinator | G4 |
| OI-F023-10 | Column security on the escalation note mirrors the risk description's | confirm in sandbox; require changes before any sandbox use of the note | Confirm | architect; security lead | before G5 |
| OI-F023-11 | Store roles let a user who may edit a risk add and end its links and relations, no wider | confirm in sandbox; raise a CR for the roles | Confirm | architect; security lead | first sandbox run |

## Decided (plan feedback 1, 7 Dec 2026; coordinator under DLG-001, logged for the owner)

| ID | Decision | Still to do |
|---|---|---|
| DEC-F023-01 | CR-F023-01 approved with the completions | architect re-checks at G5 |
| DEC-F023-02 | CR-F023-02 approved: `approve` `risk-escalation` for SRIH S&E Lead only. Interim | security lead reviews at G5 |
| DEC-F023-05 | CR-F023-03 and CR-F023-04 approved | — |
| DEC-F023-07 | Pack: the next free version at this feature's rebase; seeds re-derived; the 18 existing risks unchanged | — |
| DEC-F023-08 | Count correction SCH-01 accepted | approving G3 re-approves the spec |
| DEC-F023-13 | Speed: quick checks only here; WVR-PERF-01 (the owner's standing rule) | the waiver file is not in this checkout |
