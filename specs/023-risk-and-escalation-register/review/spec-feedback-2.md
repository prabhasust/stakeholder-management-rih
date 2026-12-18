# spec gate feedback #2

Spec feedback 2 for F-023 (coordinator agent under DLG-001, 7 Dec 2026). The additions of feedback 1 are in. Spec review pass 2 found 3 blocking items; decisions below. Fix them and the worth-fixing items, then stop at the spec gate.

## Blocking, decided
1. **Escalated count.** `RSK-TWICE` is escalated to ELT, then to Board, then cleared with a note. The seed then holds exactly 3 escalated risks, as SYN 12.2 says, and `RSK-TWICE` still tests both the level change and a clear.
2. **Settings screens.** My feedback 1 wrongly listed "settings for the matrix and contacts" as F-023 screens. They are F-034's (FR-004, FR-023). Remove them from FR-030 and Story 6 scenario 5. State that the theme rule binds F-034 when it builds them.
3. **Matrix colours.** The matrix setting gives each band one of three colour levels (green, amber, red), set by the hub administrator together with the band's name. A cell's colour is its band's level, never a rule in code and never a match on the band's name. The pack's synthetic matrix gives every band a level. The answer key records each cell's band and level. If the F-005 settings schema cannot hold the level in the matrix setting's value, the plan raises a change request at G3. The colours come from the green, amber and red meaning tokens, always with the band's word.

## Worth fixing, decided
- **Home card size:** the card shows the full 5 × 5 matrix in the target's style (the target's 3 × 3 is only an illustration).
- **Conditions:** make Story 2 scenario 6 and SC-011 conditional, as FR-031 is. If F-051 is still not on the base at the rebase before G5, the card is carried and the G5 pack says so.
- **Hidden facts:** the four header facts (rating, status, owner, escalation) are visible to anyone who may open the risk; none is masked by the access model. Drop the "Hidden" clause for the risk header and keep the general rule for related lists.
- **The word "rating":** add the rule from F-051's moved-out note: "rating" appears only for a risk (header fact, matrix, register table, Home card), never beside a person, organisation or relationship. Mark the coverage row accordingly.
- **FR-020 wording:** "the number of listed risks, counted only over those the user may open".
- **Assumptions:** mark Q1 to Q5 as accepted in the "Assumptions and proposals" row and in the tagged lines.
- **G2 pack section 4:** cite review passes 1 and 2 and their findings.
