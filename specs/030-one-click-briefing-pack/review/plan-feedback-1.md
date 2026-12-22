# plan gate feedback #1

Fix the blocking finding in the plan gate review (`specs/030-one-click-briefing-pack/reviews/plan-review.md`, Blocking item 1: seal size). Also fix the "Worth fixing" items below. Make these changes in `specs/030-one-click-briefing-pack/`. Do not edit the spec or any human-owned file.

1. **Seal size (blocking, FR-018).** Do the arithmetic, then make the limits agree.
   - `research.md` R-15 (line 232): state the per-line seal cost: a 16-character `lineId`, a 64-character digest, a 36-character uuid per source, and the 4/3 base64url growth.
   - Use that cost to set a real cap on lines per pack, citations per line and `drawnOn` size.
   - You may shorten the digests to 16–32 hex characters, since the payload is HMAC-covered. You may also compress `drawnOn`, or derive the seal limit from the caps. Record the choice as a DEC.
   - `architecture/ADR-F030-01-pack-seal.md` line 12: replace "about 2,000 lines" with the computed figure.
   - `data-model.md` §6 and `contracts/briefing-bff.openapi.yaml`: align `Seal.maxLength`, `Section.lines.maxItems` (now 2,000), and the 4,000 / 70,000 / 600,000 body limits from CR-F030-07.
   - `plan.md`: state what generate does at the cap. Cut the pack, use the "shortened" wording, and add a notice. Generate must never return a seal larger than the contract allows.
   - `test-strategy.md`: add T-SEAL-03, an over-size seal test. Cover both the generate-at-cap behaviour and the rejection of an oversize request.
2. **Dangling cap reference.** Add one table of all caps to `data-model.md` §3. Take the numbers from `research.md` R-15: ≤400 interactions, ≤200 artefacts per kind, ≤500 links, and the others. Point `plan.md` "Constraints" and `threat-model.md` S-30-13 at that table.
3. **Contract completeness.** Declare `TooLarge` (413) on `generateBriefing`, `actOnAiLine` and `markBriefingReviewed`. State the response for a `lineId` that is not in the seal (400 or 409, pick one and say why). Keep the contract consistent with `data-model.md`.
4. **Pack version wording.** Change `plan.md` Summary item 7 to match DEC-F030-10 ("2.31.0 if the base is 2.30.0").
5. **ADR-F030-04.** Add a sentence to the Data section. The row class is `general` only because the N1 rule (`isNoMoreRestricted`) has already been applied to the `sources` references. N1 must not be dropped.
6. Record any new decision in `plan.md` and the decision log. Do not change `tasks.md`.

Coordinator rulings (DLG-001, most restrictive):
7. **Specialist reviews now, not at G5.** This feature adds an AI operation and changes a connector and its mock. Run E09 (AI) and
   E12 (integration) in this revise and record them under `reviews/`. Fix any blocking finding they raise.
8. **DEC-F030-03 against FR-012.** The plan must not depart from the approved spec. Make the design follow FR-012 (written as the
   signed-in user). If that cannot be done, record the conflict as a G02 report for the owner and leave DEC-F030-03 marked open,
   not accepted.
9. **Open items for the owner, not to be decided in this revise:** DEC-F030-13 (untagged PDF; interim: Word is the accessible
   format), DEC-F030-04 (Story 5 scenario 6(b) not met), OI-F030-03 (documents as briefing sources).
