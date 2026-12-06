# Ring-fencing and residency assessment (D14) — F-016

**Ready for review** (drafted by the agent; the compliance owner and security lead decide).

## Surfaces added (each joins `tests/security/ring-fencing-surfaces.ts` with `builtBy: "F-016"`, the access probe and the canary sweep)

| Surface | Door | Rule applied | Check |
|---|---|---|---|
| Person timeline | `getTimeline` (person) | F-006 read sequence on interactions, links, people; draft rule; removed left out; visible people only | TS-03, TS-04, TS-07, TS-08 |
| Organisation timeline | `getTimeline` (organisation) | as above, over F-014's roll-up as the user; hidden levels per F-014 FR-020; one 503 fallback outside simulated mode | TS-06, TS-08 |
| Timeline filters and keyword | `getTimeline` filters; `getTimelineFilterChoices` | choices from visible entries only; role and person filters over visible links (no inference) | TS-09 |
| Interaction record page | `getInteraction` | one 404 for missing, hidden, removed, another's draft; opinion masked; logged reads | TS-07, TS-15 |
| Interaction form people search | F-014 `searchStakeholders` (reused) and request person ids | read as the user; hidden = unknown | TS-12 |
| View source | `getInteractionSource` | interaction read as the user first; source as the user, own mailbox and calendar; documents through the gateway's `canSee` | TS-21 |
| Source documents | `listSourceDocuments` | folders the user may open | TS-22 |
| **Restore list** (G2 condition 1) | `listRemovedInteractions` | right holders of the kind only, in scope and level; drafts only for their owner | TS-25, TS-03, TS-08 |
| F-013 generic doors and F-014 pages (changed behaviour) | `listRecords`, `getRecord`, `searchRecords`; register pages | draft rule and "link follows its interaction" in F-006 (CR-F016-02 A) | TS-07 |

## Assessment (Inferred, for the people who confirm)

1. Every store read in F-016 is made as the signed-in user through F-006; nothing is read by a service identity.
2. The draft rule and the removal rule are in F-006, so every surface (new and existing) applies them; the mock copy
   (RS-20) is early warning only.
3. No view carries a count of anything hidden; entries carry only visible people; filter choices come from visible
   entries; the role and person filters do not match through hidden links.
4. Ring-fenced (retail-facing) interactions follow the scope rule like any other; the pack's Retail-facing canary
   interaction is swept on every new surface (FR-031 item 6).
5. Open: whether Dataverse can also enforce the draft rule in the store (OI-F016-01); the organisation timeline's
   hierarchy depends on OI-F014-01 and takes F-014's one fallback.

## Residency

| Component | Data classes | Where (simulated) | Hosted | In Australia? |
|---|---|---|---|---|
| Timeline block, interaction screens | general, general-personal, sensitive, opinion (profile holders) | browser, loopback | F-011 | Yes (local) |
| Interaction doors (backend) | as above | loopback | F-011 (Australia required, P9) | Yes (local) |
| CON-08, records mock | as above | loopback | Dataverse per catalogue | Yes per catalogue |
| CON-02, CON-03 and mocks | mail ≤ sensitive, calendar ≤ general-personal, in transit, header only | loopback | SYS-002 / SYS-021 residency is a placeholder in the catalogue (REG-002) | To confirm (REG-002, compliance owner) |
| CON-05, documents mock | general, sensitive, restricted (header only) | loopback | SharePoint per catalogue | Yes per catalogue |
| Pack, seeds, answer key | synthetic | repository, CI | — | As approved at F-001 |

No new region, service, SaaS product or model.

## Sources used

As `plan.md` "Sources used".
