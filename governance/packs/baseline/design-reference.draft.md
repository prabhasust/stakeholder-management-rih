<!-- status: draft | owner: product-owner | prepared: 30 Nov 2026 -->
# Front-end design reference (draft for the baseline)

## Purpose
Say in words what the web app should look and feel like, so every agent and developer works from
the same picture. The product owner supplied four reference images as an **impression**: two record
pages from established CRM products, one account page with a timeline, and one stakeholder circle
map. This brief records the patterns to take from them. The images themselves are third-party
material and are not part of the baseline.

**To use it:** the product owner reviews it, moves it to `governance/baseline/design-reference.md`,
adds a row to `BASELINE-MANIFEST.md`, and approves it with the rest of the baseline (G0).

## 1. What to take

### 1.1 App frame
| Pattern | In the hub |
|---|---|
| Slim top bar | App name, global search, quick create (+), notifications, help, the signed-in user |
| Left navigation, grouped, collapsible | Groups such as Home / Recent / Pinned, My work, Stakeholders, Engagement, Insights, Administration. The current item is clearly marked |
| Environment banner | The "SIMULATED DATA" marker sits in the top bar whenever the app is not in live mode |
| Status bar at the foot of a record | Record state and a save indicator |

### 1.2 Record page (organisation, person, issue, commitment)
| Pattern | In the hub |
|---|---|
| Header | Initials avatar or type icon, record name, record type, and three or four key facts on the right (owner, status, priority, last interaction) |
| Action bar | Follow, Edit, New interaction, New relationship, then a "more" menu. Only actions the user's role allows are shown |
| Tabs under the header | Summary first, then Details, Related and feature tabs |
| Summary in three columns | Left: key details. Centre: timeline. Right: assistant and insights |
| Details as collapsible sections | Fields in two columns, edit in place with a pencil, required fields marked. A field the user may not see is shown as masked, never as empty |

### 1.3 Timeline (centre column)
- A search box, then a one-line "add a note" box at the top.
- Quick actions as tabs or buttons: log an interaction, new commitment, new task, save an email.
- Filters (time, type, owner) with the active filter stated in words.
- "Upcoming and overdue" grouped first, then history, newest first.
- Each entry: type icon, who, a two-line summary, date, and a status pill (Active, Overdue, Closed). Entries expand in place.
- System entries (record created, owner changed) look different from entries a person wrote.

### 1.4 Assistant and insights (right column)
- Suggestions appear as small cards that can be dismissed. Each links to the source it came from.
- A suggestion's button opens a draft for the person to review. Nothing is sent or saved by the assistant itself.
- A relationship summary card may show a status with the reasons listed under it, in plain words.

### 1.5 Light social features
- A Follow button in the action bar and an activity feed tab beside the timeline (FS section 6.20).
- Mentions and "noted" acknowledgements in feed entries. No public reactions on sensitive records.

### 1.6 Stakeholder map
- Concentric rings for the level of engagement, with the closest group in the centre. Each person or organisation is a labelled marker placed in a ring.
- A small marker beside each shows relationship status. It uses an icon **and** a text label, never colour or an emoji alone.
- The same information is available as a sortable table, for keyboard and screen-reader users.
- Selecting a marker opens the record's summary.

## 2. What not to take
- Any product's name, logo, colours, icon set, wording or exact layout. The hub has its own look; these images show patterns only.
- Sales ideas that are not in the Functional Specification: revenue, opportunity, quotes, orders, deal scores.
- A numeric score or grade for a person or relationship. If one is ever proposed it needs the privacy and automated-decision assessment first (template D12) and the open item on automated decisions.
- Emoji as the only sign of sentiment. Sentiment about a person is opinion data: it follows the sensitivity and field-masking rules like any other restricted field.

## 3. Look and feel
- Light theme: neutral grey page, white cards, one accent colour, generous white space, calm density.
- Colours, type and spacing come from theme tokens, so a client's brand can be applied without changing components (the product is client-neutral).
- Accessibility and performance follow the front-end standard and the Non-Functional Specification; nothing here overrides them.
- On a narrow screen the three columns stack: details, then timeline, then assistant.

## 4. Where each pattern lands
| Pattern | Feature in `features.yml` |
|---|---|
| App frame, navigation, environment banner, theme tokens | F-010 Web app shell |
| Record page, details sections, timeline, tabs | F-013 Record screens framework |
| Timeline content | F-016 Interaction history, F-021 Commitments |
| Assistant and insights column | F-019, F-028 |
| Follow, feed, mentions | F-035 Activity feed and light social features |
| Stakeholder map | F-025 Priority, relationship status and heat map |

## 5. Decisions (proposed; the product owner confirms by approving the baseline)
These answers were proposed by the assistant at the product owner's request. Each is a default that
stays inside the Functional Specification; change any of them before approval.

| # | Question | Proposed answer |
|---|---|---|
| 1 | Does any record show a stage bar across the top? | **No, not in the MVP.** The Functional Specification does not ask for one. The record header shows status as a pill instead. Revisit for escalations after the pilot |
| 2 | Which facts sit in the header of each record type? | See the table below. At most four, and a fact the user may not see is masked |
| 3 | What do the rings of the stakeholder map mean? | **Priority tier**, highest in the centre. The marker beside each stakeholder shows **relationship status** (FS section 6.10) |
| 4 | Are the reference images kept in the repository? | **No.** They are screenshots of other companies' products. This brief is the reference |

### Header facts by record type (proposed)
| Record | Fact 1 | Fact 2 | Fact 3 | Fact 4 |
|---|---|---|---|---|
| Organisation | Relationship owner | Priority | Relationship status | Last interaction |
| Person | Organisation | Role or title | Relationship owner | Last interaction |
| Issue | Status | Owner | Priority | Next review date |
| Commitment | Due date | Status | Owner | Stakeholder it was made to |
| Risk | Rating | Status | Owner | Next review date |

Field names follow the glossary and the data model in the Functional Specification, section 5; where
a name here differs, the specification wins.
