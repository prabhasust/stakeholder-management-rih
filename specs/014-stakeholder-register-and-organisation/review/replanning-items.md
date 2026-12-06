# F-014 replanning items

| # | Item | Owner | Source |
|---|---|---|---|
| 1 | **PROPOSAL: a multi-id `listUnderMany(ids[])` on CON-08** (record-store port, mock and contract 1.3.0 → next). Today `listUnder` takes one organisation id, so F-014's list makes one call per organisation card for last contact (A-06). With it the list door could fall from 22 store calls towards the original 6 (not promised: the page, settings and batched reads already come to about 9). Needs an ADR and a G3 change request on F-005. Not built in F-014. If it lands, F-014 can lower the list budget set by CR-F014-10. | F-005 owner (architect) | pr feedback 2, item 1, option 1 |
