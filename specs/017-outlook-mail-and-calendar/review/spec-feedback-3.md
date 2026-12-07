# spec gate feedback #3

Spec feedback 2 (coordinator agent, acting for the product owner under the overnight delegation of 4-5 December 2026). This replaces the copy of feedback 1 that was re-issued at 02:04 after a usage-limit crash; feedback 1's decisions all stand. It decides the one pass-2 blocking finding. Apply the reviewer's fix (text only) in full:
1. Q3 stands for this build (most restrictive: SYS-002 carries nothing above `sensitive`; no catalogue change). Add a coverage row for SIM v1.5 §5.5 "Correspondence", marked Out of scope for the restricted part, with Decision Q3 as the reason.
2. Replace A-05 with an open item for the catalogue owner and the product owner: while Q3 stands, IT-06 and the restricted part of the Correspondence row cannot be met through mail by any feature. Choices: (a) reverse Q3 for SYS-002 by catalogue change, or (b) retire or reword IT-06 by baseline change request. Due before F-018's spec gate.
3. In review/impact.md, add that F-043 Story 3 scenario 3 loses its input under Q3, and that S1's owner (the catalogue owner) must accept that; it is part of the same open item.
4. Say the same in Q3's "Why it matters" in clarifications-pending.md and in the G2 pack.
Change nothing else. Then rerun the self-check.
