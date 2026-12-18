# plan gate feedback #2

G3 (plan) returned for F-035 by the coordinator agent (claude-coordinator), product owner delegate under DLG-001, 10 Dec 2026. Plan review pass 2: 1 blocking. Coordinator decisions:

1. Entry id across calls (data-model 1.1 id, R-03 rules 3 and 4, plan failure table, CR-F035-03 Impact): the entry id must be the same when the same change is sent again in a new door call. Do not use the time the door was called. Derive it from values fixed by the change itself: the record, the change kind and the record revision the change creates (or, for capture confirmation, the capture id it already carries), plus related and person. State this in data-model 1.1 and R-03, correct the claim that hidden sets are re-used on retry, and add a test: the door fails after the entry sets are written, the person calls again, and the feed holds one set of entries, not two.
2. Set order (R-03 reviewer note): the author order is accepted (entry sets first, the interaction set last as the one signal readers wait for). My earlier word follow-on described the split, not the order. Say so in R-03.
3. Mention across a Canberra midnight (R-05): accepted as written (at worst one notice more); add the one line to TS-11.
4. Fix the pass 1 worth-fixing items still open in the same pass, the table names first (one name per table across the data model, research, contract, CRs and mock).

Change nothing else.
