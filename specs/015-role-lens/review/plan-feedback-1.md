# plan gate feedback #1

Plan feedback 1 for F-015. Coordinator agent, product owner delegate under DLG-001. 8 Dec 2026, 13:45.

Fix the five blocking findings and every "Worth fixing" point in `reviews/plan-review.md` pass 1. Each decision below is the most restrictive option, or the one that keeps the approved spec unchanged.

**DEC-F015-01 is done.** The coordinator merged the base (`b97e7df`) into `sdd/F-015` as `9c46ed07`. The only conflict was the end of `docs/architecture/architecture.md`; your §16 is kept after the base's sections. Do not run `git merge`.

## Blocking

- **B1.** Do the fix as the review states. The scope-change action (mock and real store) re-sets every suggestion by RS-21 when either its target or its `suggestedPerson` moves. Add a threat, and a test for both directions that creates rows through the store, not from the seed. Put the real action in DEC-F015-03, for the security lead.
- **B2.** Lens support becomes part of the entry-kind contract (TB-01). With a lens set, `kindsFor` leaves out every kind that does not declare it. Add `entry-kinds.ts` to the change request and a case to TS-04.
- **B3.** Every served read door carries a marker, using a value such as `no-six-type-records` where it applies. List the markers for all existing read doors, including those of features no change request names. The self-test uses a door with no marker and must fail.
- **B4. Decision: cap the shown suggestions** so that a full save, including kept links and topics, always fits in 60 writes. FR-011 is unchanged: every shown suggestion is still decided in one save. State the cap and how it is derived. Do not allow partial saves.
- **B5.** Do the fix as the review states. G is a Network person at a level the owner is cleared for and the reader is not, with a reader such as `network-general` or `network-limited`. Update TS-16 and `plan.md` "G2 notes".

## Worth fixing (all accepted)

- Retry after a lost store reply answers `outcome_unknown`, as F-016 does. Test it.
- Refuse a row whose suggestion belongs to a different person, the same id on two rows, and an id both kept and rejected. Each answers `suggestion_not_shown`; add them to T-09 and TS-10.
- RS-21 refuses a create with `field` = `roles` and no person. It also refuses later changes to `suggestedPerson`, `targetRecord`, or an outcome already recorded.
- Fix the budgets: links by `artefact` are read 30 ids a call. `listAll` needs `maxPages` 50.
- W-08 shows only when there is no next page.
- State the sort across id chunks and what the cursor holds, for `listRecords` and `listRemovedInteractions`.
- **Retired role: follow the spec.** A chosen role that is retired stays chosen, marked "Retired", until the user clears it. Do not record an exception.
- State the FR-018 split so that it includes records added under DEC-F015-04, keeping Owner within 14.25% to 15.75%.
- Choose the items that get added links so that earlier answer keys stay true, and say how they were chosen.
- W-18: when suggestions fail to load, the words and action lead to "try again", never to a save that will be refused.
- The backend sets the suggestion `time`.
- P5: parse the OpenAPI file in this round (`npx --yes @stoplight/spectral-cli@6.17.1 lint` with `.spectral.yaml`) and put the result in the G3 pack.

## Defaults (confirmed by the coordinator)

ADR-F015-02, R-06 (5,000), R-11 (fail closed), P-12, the data-model §5 placeholder role under WVR-002, W-08 wording, and DEC-F015-06.

**DEC-F015-05 (not profiling, REG-003 and REG-004) is the compliance owner's decision.** Leave it open in the G3 pack as the one item for the owner. Do not mark it decided.
