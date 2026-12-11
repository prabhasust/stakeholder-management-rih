# spec gate feedback #1

F-027 spec gate (G2): returned by the coordinator under DLG-001 with the product owner's decision on Q1 (owner in chat, 9 Dec 2026 about 21:40: "A now, decide B later").

Q1 decision (product owner as security lead and compliance owner): option A as the interim. Reports carry `general` and `sensitive` data only, as integration-catalogue SYS-008 allows today. Q1 stays an open item for the product owner (options B or C later, by change request with the catalogue and compliance changes).

Make the spec consistent with option A everywhere (the independent review's blocking finding):
1. FR-012: remove the [NEEDS CLARIFICATION] marker; state option A as decided for now, with Q1 open for the product owner.
2. FR-010 / SC-002: each figure equals the app's count for the same viewer over `general` and `sensitive` rows only. Say plainly that a viewer cleared for Ministerial - restricted sees lower report figures than in the app until Q1 is widened, and show that difference on screen ("Restricted records are not included in reports").
3. FR-003 / Story 1 scenario 5: no relationship status area while Q1 is open (the status rating is `opinion`). Key relationships stay at organisation level as Q3 A says; no person or owner names in reports.
4. FR-005 / FS-RPT-03: the owner filter offers "Me" only (the viewer's own identity).
5. FR-014 / Story 2 scenario 9 and FR-042: keep the restricted row in the seed only as a plant that proves it never reaches any viewer; logging counts excluded rows, never their content.
6. Raise a baseline change request note for FS-RPT-01 and FS-RPT-03 (met in part under option A) in the spec's open items, owner: product owner.

Also fix the review's worth-fixing items: define what each area shows; mark the dashboard terms as proposed for the glossary owner; keep build words (backend-for-frontend, contract file, theme file, embedded report) for the plan; say the plan must name where a personal view lives and treat it as an access-controlled surface; note in Q2 that the compliance reviewer gets no dashboards although FS 2.2 gives it export; make the plan's first task verify the ten fixed viewer ids (A-05).

Q2 to Q5 defaults are accepted as written. Screens follow design/design-system.md section 12 and the concept 04 pattern used by F-021, in theme v3 with the owner palette (design-system.md 0.5 to 0.9).
