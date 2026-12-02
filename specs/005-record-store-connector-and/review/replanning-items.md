# Items for the product owner at the next replanning (F-005)

**Ready for review.** Three things F-005 needs from the backlog, which is outside this feature's folder and outside what an agent may edit (`features.yml` is human-owned). The product owner decided each at plan gate feedback #1 (2026-12-01); this file lists them so they are not lost. None is built or assumed by F-005.

| # | Item | Why F-005 needs it | Decision | What the product owner does | By |
|---|---|---|---|---|---|
| 1 | **A new backlog feature for the real Dataverse solution**: the tables, columns, choices, security roles, owning teams, column security (including the profile that stops any hub role touching the standard Contact table's prohibited-data columns) and the plug-in that enforces the cross-record rules RS-01 to RS-05, RS-07 and RS-13 | Until it exists, the real store does not enforce the rules the mock copies (threat S-16), and access evidence stays simulated. The sandbox run (T-PAR-01) needs it | CHK047, DEC-F005-02 option A (also DEC-F005-04) | Add the feature, with its sandbox suite, and place it before the first sandbox run | Next replanning |
| 2 | **A carrier for NFR-PRV-05 and DC-10** (find, correct and export all records about a named person) | F-005 adds every table that procedure must reach and lists each field's class, but builds no procedure | CHK048, DEC-F005-12 (Q7) option A | Name a later MVP feature and add NFR-PRV-05 and DC-10 to its entry | Next replanning |
| 3 | **NFR-DAT-10 in F-028's entry** (search by meaning) | F-005 provides keyword search only and leaves search by meaning to F-028, whose entry names only FS §6.13 | CHK049 (noted) | Add NFR-DAT-10 to F-028's description in `features.yml` | Next replanning |

Also for the replanning, from the same feedback: F-006 designs who may change a record's scope or sensitivity and the cascade to children and links (DEC-F005-06 option B, RS-13), and F-013 must prevent a double submit and tolerate several single-record calls for one meeting (CHK015, CHK042).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/005-record-store-connector-and/review/plan-feedback-1.md` | Plan gate feedback #1, 2026-12-01 | `f03d702b93d1` |
| `specs/005-record-store-connector-and/checklists/open-items.md` | 2026-12-01 | `4ea2ad7b5a2e` |
