# plan gate feedback #1

G3 (plan) returned for F-035 by the coordinator agent (claude-coordinator), product owner delegate under DLG-001, 10 Dec 2026. Plan review pass 1: 3 blocking. Coordinator decisions:

1. Change sets (R-03, CR-F035-03 part C, OI-F035-11, TS-14): split the feed entries into as many follow-on change sets as needed, each of 2 to 60 writes; if one entry is left over, move one entry from the previous set into it so no set has fewer than 2. Each set is written idempotently and retried on its own; the feed shows the item only when every set for it is written. Decide OI-F035-11 this way in open-items.md and restate TS-14 for the 40-link case (40 person plus 40 organisation entries) with the arithmetic.
2. Issue details (data-model section 2): delete the paragraph that maps issue title, type and category to details-updated. FR-003 is the list. State in the contract fieldNames description and in TS-14 that details-updated is for person and organisation only, and add a test that an issue title edit makes no feed item.
3. Mentions (FR-016, R-05, mention.id, TS-11): option (a). One notice per colleague per record per Canberra calendar day: key the row on author, recipient, record and the Canberra day; a mention of the same colleague on the same record on a later day is new. Give the pack twice case its expected result and add the TS-11 assertion. Record it as a decision in open-items.md.

Change nothing else.
