# tasks gate feedback #1

Tasks feedback 1 (product owner, also tech lead under WVR-001). Not approved: one blocking finding. tasks.md can change only before G4, so fix it now and refresh the G4 pack.

1. Blocker, phase order (option a). Move T045 and T046 after T061. Move the hub-unavailable, 375 px and 320 px cases of T064, and the dark, contrast, 375 px and 320 px cases of T068, into one closing verification task after T092. Make the Dependencies list and the Phase 4, 6 and 7 checkpoints claim only what those phases can reach.
2. Seed counts (U1): T034 and T035 read expected counts from the seed and the pack configuration, never a literal. T037 stops for a G3 change request if F-008's cast conflicts with FR-026.
3. Guard tests (C1): T055, T036, T093 and T094 can pass before code exists. Word them as guard tests and record them as P10 gaps in implementation-notes.md. T104 claims failing-then-passing only for the tasks that really do.
4. Rollback (I2): T102 states that rollback returns to F-008's seed (pack 2.3.0, F-008's generation), not GEN-004 on pack 2.2.0.
5. Escape on the notice (I4), decided: Escape closes the dialog and records no acceptance. The shell then shows only a "Read the notice to continue" panel that reopens it. No hub content is shown until the notice is accepted. Reword T083 and T084 and test both.
6. Catalogue import (Q2), decided: the navigation catalogue moves to a shared module under packages/ (no new npm dependency). The web app, the backend loader (T009) and the pack generator (T040) all import it from there, so nothing imports from apps/web/src.
7. T075 also tests hover. T031 cites T028 as its test.
8. Q1: use the next unused generation id. Q3: the human prerequisites H1 to H9 are confirmed as listed.

Run the analyze checks again and refresh the G4 pack.
