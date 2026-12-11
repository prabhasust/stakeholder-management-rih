# Clarifications pending — F-035 Activity feed and light social features

Raised at specify on 2026-12-10, with no person available. For each question the default is the most restrictive option, the cheapest to reverse and the closest to the approved baseline (`prompts/clarify-headless.md` step 3). Each default is applied in `spec.md` and marked "(assumed - pending review)". A person confirms or changes each one at G2.

## Q1 — Which parts of the feed family handed over by F-051 does F-035 build?

**Why it matters**: F-051's plan feedback moved the "light social feed" family (first F-051 spec FR-008 to FR-014, FR-020, and its Q3 and Q4) to F-035 (`specs/051-design-system-families-for/review/moved-out.md`). That file also says the roadmap owner has not yet added it to F-035's brief, and F-035's `features.yml` brief names only FS 6.20 and S21. The family includes a composer for "Log an interaction" and "Add a note", threaded notes, attachment and email previews, a captured-item label and a conversation list. Those serve S2, S6 and S7, which other features own. F-051's Home also has a "Recent changes" row that a later feature may fill.

| Option | Answer | Implications |
|---|---|---|
| A | Build only what FS-SOC-01 to 06 and S21 need: the feed card (with the change in words, not the record's summary), "Noted" and "Follow" as the only acknowledgements, the system entry look, the no-hidden-field and internal-only rules, the trust strip on the feed card, and the mention picker. Leave the Home row empty | Stays inside the brief. The composer, notes, previews, captured-item label and conversation list wait for the feature the product owner names (P-04) |
| B | As A, plus fill the Home "Recent changes" row with the user's newest feed items | One more surface on Home, for the ring-fencing pack. Small extra scope |
| C | Build the whole moved family, composer and threaded notes included | Adds stored free text (notes) and the BRU-14 reminder. Much more scope than the brief. Overlaps F-016 and F-018 |

**Recommended default: A.** It is closest to the brief and adds the fewest surfaces. Adding B later is one Home registration. **If another option is chosen**: B adds one story scenario, one surface for the ring-fencing pack and an answer-key entry. C needs the brief changed, more pack cases (free-text notes written under WVR-002), and probably a split to stay within the task cap.
**Applied** in FR-004, FR-015, FR-021, FR-028, A-06, Scope coverage.

## Q2 — What does a mention carry?

**Why it matters**: FS-SOC-03 says "mention a colleague on a record" and does not say whether the author writes a message. Free text written about people could hold opinion (DC-08) and would make the mention a new store of free text. FS-SOC-05 bars hidden fields from "mentions and their notifications".

| Option | Answer | Implications |
|---|---|---|
| A | No free text. A mention names 1 to 10 colleagues and the record; the hub writes "<author> mentioned you on <record name>" | Nothing written about people is stored. Cheapest to build and test |
| B | A short message (up to 500 characters) shown only to colleagues who may open the record, with the BRU-14 reminder | A new free-text field. It needs a data class (likely `sensitive`), a column-security decision and screening of pack text written under WVR-002 |
| C | A mention is an "@name" inside a note | Needs the composer and threaded notes (Q1 C) |

**Recommended default: A.** It is the most restrictive, stores no free text and keeps the notice free of opinion by design. **If another option is chosen**: B adds a field, a classification by the compliance owner (DC-02), a validation rule and pack text. C depends on Q1 C.
**Applied** in FR-015, FR-016, Story 3 sc. 1 and 4, Key Entities.

## Q3 — How is a mentioned colleague notified, while Notifications (F-032) is not built?

**Why it matters**: FS-SOC-03 says "the colleague is notified". The hub's notification channels are Teams and mail (FS 6.17), through CON-04 and CON-02. Those belong to F-032, which is not merged. F-051 FR-036 keeps the header's notifications control absent until its feature exists.

| Option | Answer | Implications |
|---|---|---|
| A | Inside the hub only. The notice appears in the colleague's feed under "Mentioned" within 5 minutes. F-035 sends nothing by Teams or mail; F-032 may add delivery later under this spec's rules | No connector use. Nothing can leave the hub. A colleague sees the mention when they open the feed |
| B | F-035 also sends a Teams message through CON-04 and its mock | Builds part of F-032's work early. Adds a connector touchpoint, a Teams mock seed and notification-text tests |
| C | F-035 waits for F-032 and adds no notice | FS-SOC-03's acceptance cannot be shown in this feature |

**Recommended default: A.** It meets "notified" inside the hub, sends nothing out (D20), and leaves Teams and mail to the feature that owns them. **If another option is chosen**: B adds SYS-003/CON-04 to the touchpoints, a D11 update and a Teams mock seed, and moves work from F-032. C leaves FS-SOC-03 partly uncovered.
**Applied** in FR-017, Story 3 sc. 4, Integration touchpoints, Scope coverage.

## Q4 — Which changes make a feed item, and how are hidden and sensitive fields treated?

**Why it matters**: FS-SOC-01 says "recent changes" and S21 says each item shows "what changed", but neither lists the changes. FS-SOC-05 says a feed item never shows a hidden field. The F-005 schemas class interaction summary, decisions and outcomes, issue description and state of play, and commitment description and closure note as `sensitive`. Notes, stakeholder views, sentiment and every assessment field are `opinion` and column-secured.

| Option | Answer | Implications |
|---|---|---|
| A | Only the change kinds of FR-003. An item shows `general` fields only. It names a changed `sensitive` field without its text, and never names or shows an `opinion` field. A change to `opinion` fields alone makes no item | Nothing hidden or sensitive leaks into the feed, for any user. The feed says what changed, but not the detail |
| B | As A, but show the text of `sensitive` fields (for example a two-line summary) to users who may open the record | Closer to F-051's card design (two-line summary). More detail in one place that gathers many records |
| C | Every field change, with old and new values, except `opinion` fields | Most detail. A larger surface for the ring-fencing pack. Harder to test |

**Recommended default: A.** It is the most restrictive and the simplest to test. Showing more later is a screen change. **If another option is chosen**: B changes FR-004 and FR-010 and adds summary cases to the answer key. C needs a value-by-value answer key and a field allow-list.
**Applied** in FR-003, FR-004, FR-010, Story 6 sc. 3 and 4.

## Q5 — Who sees "noted" marks?

**Why it matters**: FS-SOC-04 says a user marks an item noted "so authors can see their update was read". It does not say whether other users see the marks. Marks record what staff have read, which is personal information about hub users.

| Option | Answer | Implications |
|---|---|---|
| A | The author sees who noted their item and when. Every other user sees only their own mark | The least exposure of staff reading behaviour that still meets FS-SOC-04 |
| B | Everyone who may open the record sees who noted each item | More visible to the team; shows who reads what to everyone |
| C | The author sees a count only, no names | Less than "see their update was read" may mean |

**Recommended default: A.** It is the literal purpose in FS-SOC-04 and the least exposure. **If another option is chosen**: B widens FR-020 and the answer key. C narrows FR-020 and Story 4 sc. 3.
**Applied** in FR-019, FR-020, Story 4 sc. 3 to 6.

---

`assumed=5 open=0`
