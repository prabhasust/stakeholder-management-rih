# Privacy and automated-decision assessment (D12) — F-016

**Ready for review.** Drafted by the agent; the compliance owner decides (REG-003; REG-004 To confirm). No AI runs in
the hub or a mock; no automated decision about a person is made.

| ID | Data or processing | About a person? | Assessment (draft) | Control | Test |
|---|---|---|---|---|---|
| PA-01 | A person's timeline (who met whom, when, in what role) | Yes: work engagement of named government contacts | Work details only (DC-06); the same purpose as the register; no score, rank or sentiment shown (A-07) | access per person and link; drafts and removed left out | TS-04, TS-07 |
| PA-02 | Notes and stakeholder views (opinion) | Yes | Opinion about named people (FS-ACC-05); column-secured, masked elsewhere, reads logged, never in entries, filters, messages or logs; reminder to keep them professional (BRU-14 Proposal) | F-006 `hiddenFields`; access log | TS-15 |
| PA-03 | "View source" of an email, event or document | Yes (senders, organisers) | Only the signed-in user's own mail and calendar; header only; nothing kept (D12, DC-07) | gateways as the user | TS-21 |
| PA-04 | Calendar read without capture opt-in (CR-F016-06) | Yes | One event the user chose, at their request, while signed in; not capture. **Decision for the privacy and compliance owner** (DEC-F016-09); until decided, no event source opens | CR-F016-06 | TS-21 |
| PA-05 | Pack text (subjects, notes, stakeholder views) | Invented people only | Written under WVR-002, logged, screened (decision 5); professional, factual wording | generator checks | TS-29 |
| PA-06 | Removed interactions kept | Yes | BRU-10 keeps them; retention itself is F-006/F-008 | — | TS-25 |

**Profiling (REG-004)**: the timeline assembles one person's engagement history but makes no evaluation, prediction or
ranking. The agent's view is that it is a record view, not profiling; the compliance owner decides (OI-F016-09).

**Automated decisions**: none.

## Sources used

As `plan.md` "Sources used".
