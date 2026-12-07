# Impact of spec feedback 1 — F-037

Spec feedback 1 (`review/spec-feedback-1.md`) changed `spec.md` and `clarifications-pending.md` only.

## Downstream artifacts in this feature

**Observed** (2026-12-04): this feature has no `plan.md`, `research.md`, `data-model.md`, `contracts/`, `quickstart.md`, plan-stage checklists or `tasks.md` yet. Nothing downstream needs rework. The plan, when written, must carry:

- Q1: CON-15 owns the consultations read; the portal mock has no consultations interface (SIM 5.5 as written).
- Q2: one scope per item (Network for public items; the lodger's scope for submissions); audience is the reading connector's service identity only; A-06 applies the same to the fault fixtures.
- Q3: the receipt identifier is sent as `public` for sending only; nothing else is sent (OI-04).
- FR-024: B4 consultation at T−8 months to T+21 days, also in the policy-items feed; policy item as a new pack kind with its answer-key record first (SYN-KEY-01); submission statuses received, under review, closed (Proposal P-07).
- FR-003 / P-06: the consultation paper is read as a reference (link and metadata), not the PDF body.

## Other features and human-owned files

- F-045 (`features.yml`) names CON-16 for consultations; by Decision Q1 it plans against CON-15 until its description is changed (OI-02, product owner).
- Catalogue SYS-023 `purpose` and SIM v1.5 §3.2 CON-16 row say "Reads consultations and submissions" (OI-02, Catalogue owner). Possible SYS-023 data-class change (OI-04). Not edited here: human-owned.
- F-044 and F-045 decide whether a seed item's scope carries to a hub record they create (Decision Q2).
- Roadmap items for the product owner: OI-01 (FS-R2-05), OI-05 (content type 13 drafts and review comments).
- `checklists/requirements.md` and the G2 pack were refreshed to match.

## Spec feedback 2 (2026-12-05)

`review/spec-feedback-2.md` repeats feedback 1 word for word. It again changed only `spec.md` and `clarifications-pending.md`. **Observed** (2026-12-05): there is still no plan, data model, contract, plan-stage checklist or task list in this feature, so nothing downstream needs rework. The plan, when written, must also carry:

- A-07: the B4 consultation is one pack item with one item identifier in both the policy-items and consultations reads. It is counted once and has one answer-key record naming both reads. F-045 can then remove duplicates by identifier.
- B4 dates re-confirmed (T−8 months to T+21 days). The `policy.publish` sample scenario (FR-021, US4-16) opens a consultation with a closing date during the run, for showcase step 14.
