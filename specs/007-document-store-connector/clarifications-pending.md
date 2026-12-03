# Clarifications pending — F-007 Document Store Connector

**Needs input.** Eight questions that no approved source answered. Q2 is now decided by the product owner (spec feedback 1; spec feedback 2 repeats it, nothing new). For the other seven (Q8 was added after the independent review, pass 2), each recommended default is applied in `spec.md`, marked **(assumed - pending review)**, so the spec is complete. None of those six is a person's decision. Feedback decisions D3 to D5 and proposals P1, P2 are recorded in `spec.md` (Clarifications, session 2), not as questions here. A person confirms or changes each at the spec gate (G2). Defaults were chosen to be the most restrictive, the cheapest to reverse and the closest to the approved baseline (`prompts/clarify-headless.md`, step 3).

No question is left open as a `[NEEDS CLARIFICATION]` marker: no two approved sources conflict, every default fits the baseline, and none changes a human-owned file, needs a waiver or weakens a control.

## Q1 — What starts a document move when a record's scope or sensitivity changes?

**Why it matters**: FS-ACC-07's acceptance is "Changing a record's sensitivity moves its documents to the matching folder and updates the label within 15 minutes." But F-005 refuses any change to a record's scope or sensitivity after creation, and leaves who may change them, and the cascade to children and links, to F-006 (DEC-F005-06 option B, product owner, 2026-12-01). So in F-007 no record change can happen yet.

| Option | Answer | Implications |
|---|---|---|
| A | F-007 provides the move and proves it on request, within 15 minutes; F-006's cascade asks for it. The end-to-end measure is proved when F-006 lands, with the full check at F-036 | Smallest change; keeps one owner for the cascade; FS-ACC-07 is fully proved only after F-006 |
| B | F-007 also builds a listener that reacts to record changes | Builds against a change that F-005 refuses and F-006 has not designed; likely rework |
| C | Move F-007's move requirement to F-006 | F-006's brief says "Document rules (F-007)" is out of its scope; would leave IT-106 without a home |

**Recommended default**: A. It follows the decision already made in F-005 and leaves the cascade with the feature that designs it.
**Applied in**: Clarifications; Story 2; FR-006; SC-004; coverage rows FS-ACC-07, IT-106.
**If another option is chosen**: B adds a story and a dependency on F-006's design; C removes Story 2 and FR-006 from this spec.

## Q2 — Which connector applies the sensitivity label to a file?

**Why it matters**: CON-05 "keeps pointers and labels" (SIM §3.2), and the documents mock holds "label on a file" (SIM §5.16). CON-12 "reads and applies sensitivity and retention labels" (SIM §3.2). The permission register approves `Files.ReadWrite.All` (delegated) for CON-12 label work only (F-008). FS-ACC-07 and FS-DOC-04 need the label to match the record.

| Option | Answer | Implications |
|---|---|---|
| A | CON-12 (F-008) applies labels; CON-05 reads the label, returns it with the pointer and reports a mismatch with the folder's sensitivity | Uses the permission already approved for that purpose; no register change; the label half of the 15-minute measure is proved when F-008 lands |
| B | CON-05 applies the sensitivity label as part of store and move | Needs the security lead to extend the register entry (human-owned) to CON-05; two connectors able to change labels |
| C | Both may apply labels | Two owners for one rule; harder to audit |

**DECIDED** (product owner, spec feedback 1, 2026-12-03, under WVR-001): a variant of A. CON-12 (F-008) applies and reads labels; F-007 owns the trigger: when CON-05 stores or moves a document, the hub calls CON-12 `applyLabels` with the label the setting maps from the document's sensitivity, as the signed-in user (D1). CON-05 has no label read of its own: it calls CON-12 `readLabels` and reports a mismatch with the folder's level, and needs no label permission of its own (D2). The recommendation below is kept as history.

**Recommended default** (superseded by the decision above): A. No change to a human-owned file, one owner for labels, and nothing is hidden: a mismatch is reported.
**Applied in**: Clarifications; Story 1 scenario 10; Story 2 scenario 4; FR-007; coverage rows FS-ACC-07, FS-DOC-04, MS-13, IT-06.
**If another option is chosen**: B adds a label-apply operation to FR-002 and FR-007, and an open item for the register owner; Story 2 scenario 1 then checks the label too.

## Q3 — When SharePoint is slow or down, does the connector queue the document?

**Why it matters**: IT-122 says "Documents mock down: the record is saved; the document is queued and stored after recovery" (NFR-AVL-11). D12 says custom components hold no copy of business records, and CF-04 says a connector holds no state between calls. F-005 decided that the record store connector keeps no queue or copy. F-012 already holds a failed job item aside, with its scope and sensitivity, until a hub administrator sends it back or discards it.

| Option | Answer | Implications |
|---|---|---|
| A | The connector keeps no queue or copy; it reports "unavailable", "timed out" or "throttled". A job that must store the document later holds it aside through F-012; IT-122 end to end is carried by F-018 and F-024 | Consistent with D12, CF-04, F-005 and F-012; IT-122 is partial here |
| B | The connector keeps its own queue of files and stores them after recovery | Breaks CF-04; holds copies of restricted files outside SharePoint; needs its own access and retention design |
| C | The backend-for-frontend queues the file for an interactive upload | A copy of the file in a custom component; the screen (F-024) should instead keep the user's file and let them try again |

**Reviewer note (spec review 1)**: IT-122 ("the document is queued and stored after recovery") and D12 / CF-04 (no copy, no state in a connector) are two approved sources that pull apart; per A4 rule 4 this is raised, not chosen silently. The default follows D12 and CF-04, as F-005 did. The approver is asked to confirm Q3 explicitly, and the plans of F-018 and F-024 must each carry an end-to-end IT-122 test (OI-04 in `spec.md`).

**Recommended default**: A. Most restrictive, reuses the mechanism a person already decided for F-012, and keeps every file in the system of record.
**Applied in**: Clarifications; Story 6; FR-010; SC-005; coverage rows D12, IT-122, NFR-AVL-11.
**If another option is chosen**: B or C needs a design for where the queued file is held, who may read it and how long, and a privacy and ring-fencing review of that store.

## Q4 — Which data classes may the connector send, and what class is a file's content?

**Why it matters**: The SYS-004 catalogue entry approves `general`, `sensitive` and `restricted`. A file is one block of content, not a set of classified fields; letters and briefing notes may name invented people (work details, `general-personal`). The current seed holds `author` and `reviewers` person identifiers in each file's metadata. IT-48 needs a definite list.

| Option | Answer | Implications |
|---|---|---|
| A | Only the catalogue's three classes. A file's content takes the class matching its sensitivity (General → `general`, Sensitive → `sensitive`, Ministerial – restricted → `restricted`). No `general-personal`, `opinion` or `security` field is sent; author and reviewers are not sent as fields | No catalogue change; most restrictive; the seed's person metadata is dropped from what the connector sends |
| B | As A, and the compliance owner adds `general-personal` to SYS-004 so author and reviewer fields can be sent | Needs a change to the human-owned catalogue; adds personal data to file metadata |
| C | Class every file `restricted` | Over-classifies General documents; no different handling results, since folders already decide access |

**Recommended default**: A. It uses the approved catalogue as it stands and sends the least personal data. SharePoint records the signed-in user who stored a file by itself; the hub does not need to send it.
**Applied in**: Clarifications; Story 7 scenario 6; FR-016; SC-011; "Data and classification".
**If another option is chosen**: B adds an open item for the catalogue owner and a `general-personal` row; C changes the content rows of the classification table.

## Q5 — A document is stored for which record, and what if it is linked to several records?

**Why it matters**: FS-ACC-07 says a document carries "the same scope and sensitivity as their parent record" (one parent). FS-DOC-02 (F-024) says "A document can link to several records". A file can be in only one folder. IT-31 says SharePoint links to another scope's folder are refused.

| Option | Answer | Implications |
|---|---|---|
| A | In F-007 a document has exactly one parent record and lives in its folder; a store or move naming a different scope or sensitivity, no parent or two parents is refused. Linking to further records is F-024's, which must not widen who may see the file | Matches FS-ACC-07 and IT-31; F-024 inherits a clear constraint (Proposal P-02) |
| B | A document takes the strictest scope and sensitivity of all records it is linked to | Needs a cross-scope rule a folder cannot express when scopes differ; belongs with F-024's linking |
| C | Copy the file into each linked record's folder | Several copies of one document; breaks "one system of record" and labels drift |

**Recommended default**: A. It is the baseline's own wording and the simplest rule to enforce at the folder.
**Applied in**: Clarifications; Story 1 scenarios 2, 3; Story 2 scenario 6; FR-003; SC-003; Proposal P-02.
**If another option is chosen**: B moves part of F-024's linking rule into this feature; C is not recommended.

## Q6 — How many documents, and of which kinds, must the documents seed hold?

**Why it matters**: SYN §9.1 sets the Local pack at "10 organisations, 40 people, 150 interactions, and every plant in 9.6", with no document count; the Pilot pack has 2,000 documents and 60 formal letters (12 restricted). **Observed**: the current SYS-004 seed holds 14 items (9 documents, 3 access plants, 2 fault fixtures), none at Ministerial – restricted and none in the Retail-facing General folder, so not every folder rule can be tested. The self-check requires counts a test can compare.

| Option | Answer | Implications |
|---|---|---|
| A | Keep the current 14 items | Cannot test the restricted folders, the six-folder rule or the canary sweep |
| B | A minimum, as the product owner chose for the records seed (F-005 Q1 option B): at least one document of each of content types 7, 8, 9, 11, 13, 14, 15; at least one in each of the six folders, including a Ministerial – restricted ministerial correspondence; the pack's CON-05 access plants; 2 fault fixtures; the pack's document injection traps; at least one canary in a Ministerial – restricted document in each of Network and Retail-facing. F-048 brings the pack to Local size | Every rule has data; small enough to start fast; full size stays with F-048 |
| C | The full Pilot volume (2,000 documents) | Pilot pack is out of F-048's scope and grows with later features; slow start-up |

**Recommended default**: B. It mirrors a decision the product owner has already made for the records seed and gives every folder rule test data.
**Applied in**: Clarifications; Story 4 scenarios 12, 16; FR-028; FR-031; SC-002; SC-006.
**If another option is chosen**: A drops the restricted-folder and canary tests; C moves pilot-volume work into this feature.

## Q7 — What request limit must the connector keep 50% headroom under?

**Why it matters**: NFR-PERF-10 asks for 50% headroom against platform request limits, and CF-07 says the connector enforces the catalogue's rate limit. The SYS-004 catalogue entry has no rate limit. F-005 met the same gap for SYS-006 by moving the headroom measure to F-036 (DEC-F005-05, product owner).

| Option | Answer | Implications |
|---|---|---|
| A | As F-005: build the connector's limiter with a test-only limit and its unit test; measure headroom at F-036 | No catalogue change; consistent with F-005 |
| B | The architect adds SharePoint's documented limit to the SYS-004 catalogue entry now, and F-007 enforces it | Needs a change to a human-owned file before G3; the limit must come from current vendor documentation |
| C | Leave NFR-PERF-10 out of this feature | The connector would have no limiter; CF-07 unmet |

**Recommended default**: A. It follows the decision already made for the record store connector.
**Applied in**: Clarifications; Story 7 scenario 10; NFR-002; coverage rows NFR-PERF-10, CF-07.
**If another option is chosen**: B adds an open item for the catalogue owner and a headroom test here; C removes NFR-002.

## Q8 — Whose identity makes a move, and must that person be able to open both folders?

**Why it matters**: A cascade from F-006 may ask for a move into a folder the requester is not cleared for (for example raising a record to Ministerial – restricted). "Access check first" would then refuse a legitimate move, and falling back to the service would break FR-001 (D12, NFR-SEC-A11). Raised by the independent review, pass 2.

| Option | Answer | Implications |
|---|---|---|
| A | A move acts as the person who asked; the access check covers the old and the target folder. A cascade with no person present, or for a person not cleared for the target, is authorised by F-006 (OI-06) | Keeps FR-001 whole; leaves a gap for F-006 to design; a refused move is reported, never silent |
| B | The move acts as the service whenever a cascade asks | Breaks FR-001 and NFR-SEC-A11; widens the service role beyond folder set-up (the cross-scope removal is made as the signed-in user, tasks feedback item 1) |
| C | The move acts as the person who asked and the check covers only the target folder | A requester who may not open the old folder could move a file out of it |

**Recommended default**: A. Most restrictive and closest to the baseline's on-behalf-of rule.
**Applied in**: Clarifications; Story 2 scenario 6; FR-006; OI-06.
**If another option is chosen**: B needs the security lead to widen the service role (OI-02) and an ADR; C weakens the rule in Story 1 scenario 4.

## Summary

assumed=7 decided=1 open=0 (Q2 decided by the product owner, spec feedback 1; Q1 and Q3 to Q8 assumed - pending review)

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/semantics/integration-catalogue.yaml` | v2.7.0 | `967b17b44fea` |
| `governance/standards/graph-permission-register.yaml` | 2.7.0 | `d3ee08d550c9` |
| `governance/standards/connector-framework-standard.md` | 2.7.0 | `9ec22835bc2e` |
| `specs/005-record-store-connector-and/spec.md` | F-005 spec | `92a4e3930a25` |
| `specs/012-background-service-and-scheduled/spec.md` | F-012 spec | `c5c7fc6d6cfa` |
| `data/synthetic/seeds/sys-004.json` | Pack 2.2.0 | `26024d7f13d4` |
| `prompts/clarify-headless.md` | Unversioned | `cf59102f03ec` |
