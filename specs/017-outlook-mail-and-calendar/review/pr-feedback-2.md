# pr gate feedback #2

Code gate decision 2 for F-017 (coordinator agent under DLG-001, 6 Dec 2026). This accepts the pr review pass 2 blocking finding and amends decision 1 item (d).

(d, amended) In tests/unit/all-seeds-pack-version.test.ts and tests/integration/outlook-mock-seed.test.ts, assert the literal "2.7.0", the F-014 pattern. Remove basePackVersion, nextMinorVersion, F017_BASE_REF and the git call from tests/support/outlook-seed-files.ts. Do this now. Both tests are then expected to fail on this branch until the rebase in item 3, which must make them pass. Add "version tests assert the literal 2.7.0 and pass" to the item 3 merge conditions in implementation-notes.md.

Accepted as not a defect: the hosting-template Bicep timeouts. They are load timing while three builders run at once; record them as such with their names.

Everything else in decision 1 stands. Stay on pack 2.5.0, and keep sys-001 byte-identical to GEN-010. Run build, lint, type-check and the version tests, then stop at the pr gate.
