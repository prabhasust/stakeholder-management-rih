# Privacy and automated-decision assessment (D12) — F-027

**Ready for review (G3).** Drafted by the agent for the compliance owner, who decides. Spec governance flag "scores, ranks,
profiles or records opinion about a person": Yes (answered "no person is ranked" below). This is a draft; nothing here is
recorded as the compliance owner's decision.

## 1. What personal information the feature touches

| Data | Class (DC 2.4.0) | Where | Kept by the hub? |
|---|---|---|---|
| Report rows (counts, dates, titles, subjects, ids, scope, level) | `general` | SYS-008 → BFF memory, one request | No (FR-015) |
| Stakeholder and owner names | `general-personal` | **Not carried** in any report, file or pack while Q1 is open (FR-012) | — |
| Responsible-person id | `general-personal` | **Not sent** to SYS-008; read by the hub from CON-08 as the viewer for "Me" (ADR-F027-05) | No |
| Relationship status rating, notes, sentiment, stakeholder views, relationship comment | `opinion` | **Never** in a report (FR-011) | — |
| Restricted records | `restricted` | Never received; only a count in the log (`leftOut`) | count only |
| Personal view (owner id, list, name, filters, chart column) | `general` + owner `general-personal` | `srih_personalview` (Dataverse) | Yes, owner-only |
| Export and board-pack files | highest class of their content (General or Sensitive) | streamed to the requesting user | No |
| Log entries (acting user, record ids, counts) | `security` | F-006 access log, F-008 outbox, SYS-011 | Yes (existing logs) |

## 2. Ranking, scoring, profiling and automated decisions

- **No person is ranked.** Key relationships are listed by organisation, ordered by confirmed interactions (Q3); no
  person or owner appears in any area (`data-model.md` §1.2).
- **No score or grade of a person or relationship** is shown; the status area is absent while Q1 is open.
- **"Me"** filters the viewer's own records only; it profiles no one else.
- **No automated decision** about a person: the figures are counts; nothing is decided, sent or acted on by the hub.
- **No AI** runs in this feature (FR-027). The `FILTER-014` marker is a fixed token (`OPINION-MARKER-CON10-014`) made by the pack generator, as
  `FILTER-013`'s is; no AI writes it, WVR-002 is not used, and no hub data reaches it. The title and subject of each
  restricted plant row are taken by the script from existing synthetic records, not new written text. The E09 check of the
  pack text stays at G5 (OI-F027-05).
- **REG-004** (automated decision-making transparency) is a candidate only; whether it applies is open (OI-F027-04).

## 3. Privacy by design (REG-003 candidate)

| Principle | How |
|---|---|
| Data minimisation | `general` columns only to and from SYS-008 (DEC-F027-05); no names; personal views hold ids, not names |
| Purpose limitation | Report rows are read only to draw the viewer's own view; never kept |
| Access by need | One access rule (F-006) applied twice; personal views owner-only |
| Transparency | "Restricted records are not included in reports" on every view and file; files marked |
| Retention | No new retention: report rows and files are not kept; personal views deleted (archived) by their owner; logs per F-006 |
| Synthetic data only | Seed and answer key generated from the pack; invented people only |

## 4. Open for the compliance owner

| Item | Draft position | Status |
|---|---|---|
| DEC-F027-19 | Ring-fenced-scope rows at General or Sensitive carried as `general` (the spec's data table) | **Open** (OI-F027-03) |
| OI-F027-04 | REG-004 applicability | **Open** |
| OI-F027-02 | Sensitivity label on export files (CON-12 or client tooling) | **Open** |
| OI-09 (Q1) | Widening to options B or C would bring names and the status rating; this assessment must then be repeated | **Open** (product owner) |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/027-dashboards-and-role-based/spec.md` | G2-approved | `6d58e4875387` |
| `specs/027-dashboards-and-role-based/plan.md` | this stage | `d8504a96f8a3` |
| `specs/027-dashboards-and-role-based/data-model.md` | this stage | `1c96fae324a5` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/regulatory/domain-overlay-applicability.md` | Unversioned | `fd8752be20b0` |
